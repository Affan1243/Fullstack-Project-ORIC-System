import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { pageResult } from '../common/pagination';
import { NotificationType } from '../notifications/entities/notification.entity';
import { NotificationsService } from '../notifications/notifications.service';
import { Proposal } from '../proposals/entities/proposal.entity';
import { Role, User } from '../users/entities/user.entity';
import { MemberRole, ProjectMember } from './entities/project-member.entity';
import { Project } from './entities/project.entity';
import { AddMemberDto } from './dto/add-member.dto';
import { MemberRoleDto } from './dto/member-role.dto';
import { ProjectQueryDto } from './dto/project-query.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { Milestone } from './entities/milestone.entity';
import { Task, TaskStatus } from './entities/task.entity';

export async function createApprovedProject(manager: EntityManager, proposal: Proposal) {
  const [project] = await manager.query<{ id: string }[]>(
    `INSERT INTO projects (title, summary, "startDate", "endDate", "proposalId", "leadId", "supervisorId")
     VALUES ($1, $2, CURRENT_DATE, (CURRENT_DATE + make_interval(months => $3::int))::date, $4, $5, $6)
     RETURNING id`,
    [proposal.title, proposal.abstract ?? 'See the approved proposal PDF for the research plan.',
      proposal.durationMonths, proposal.id, proposal.submittedById, proposal.supervisorId],
  );
  await manager.insert(ProjectMember, { projectId: project.id, userId: proposal.submittedById, role: MemberRole.LEAD });
  return project.id;
}

export function changedFields<T extends object>(dto: T): Partial<T> {
  const changes = Object.fromEntries(Object.entries(dto).filter(([, value]) => value !== undefined));
  if (!Object.keys(changes).length) throw new BadRequestException('Provide a field to update');
  return changes as Partial<T>;
}

function progress(counts?: { total: string; done: string }) {
  const total = Number(counts?.total ?? 0);
  const done = Number(counts?.done ?? 0);
  return { total, done, percent: total ? Math.round(done * 100 / total) : 0 };
}

export function milestoneProgressQuery(manager: EntityManager, projectId: string) {
  return manager.createQueryBuilder(Milestone, 'm')
    .leftJoin(Task, 't', 't.milestoneId = m.id AND t.projectId = m.projectId')
    .select('m.id', 'id').addSelect('m.title', 'title').addSelect('m.description', 'description')
    .addSelect('CAST(m.dueDate AS text)', 'dueDate').addSelect('m.status', 'status')
    .addSelect('COUNT(t.id)', 'total').addSelect('COUNT(t.id) FILTER (WHERE t.status = :done)', 'done')
    .where('m.projectId = :projectId', { projectId, done: TaskStatus.DONE })
    .groupBy('m.id').orderBy('m.dueDate', 'ASC').addOrderBy('m.id', 'ASC');
}

type MilestoneCounts = Pick<Milestone, 'id' | 'title' | 'description' | 'dueDate' | 'status'> & { total: string; done: string };

export async function readMilestones(manager: EntityManager, projectId: string, offset?: number, limit?: number) {
  const query = milestoneProgressQuery(manager, projectId);
  if (offset !== undefined) query.offset(offset).limit(limit);
  const rows = await query.getRawMany<MilestoneCounts>();
  return rows.map(({ total, done, ...milestone }) => ({ ...milestone, progress: progress({ total, done }) }));
}

@Injectable()
export class ProjectsService {
  constructor(private readonly db: DataSource, private readonly notifications: NotificationsService) {}

  async access(user: User, id: string, permission: 'read' | 'contribute' | 'manage' = 'read', manager = this.db.manager, lock = false) {
    const project = await manager.findOne(Project, {
      where: { id }, ...(lock ? { lock: { mode: 'pessimistic_write' as const } } : {}),
    });
    if (!project) throw new NotFoundException('Project not found');
    if (user.role === Role.ADMIN || project.leadId === user.id) return project;
    if (await manager.existsBy(ProjectMember, { projectId: project.id, userId: user.id })) {
      if (permission === 'manage') throw new ForbiddenException('Only the project lead or an administrator can make this change');
      return project;
    }
    if (user.role === Role.SUPERVISOR && project.supervisorId === user.id) {
      if (permission !== 'read') throw new ForbiddenException('Supervising a project grants read access only');
      return project;
    }
    throw new NotFoundException('Project not found');
  }

  async list(user: User, query: ProjectQueryDto) {
    const { search, status, sortBy, sortOrder, page, limit } = query;
    const rows = this.db.createQueryBuilder(Project, 'p')
      .leftJoin('p.lead', 'lead').addSelect(['lead.id', 'lead.firstName', 'lead.lastName']);
    if (user.role !== Role.ADMIN) rows.andWhere(`EXISTS (SELECT 1 FROM project_members pm
      WHERE pm."projectId" = p.id AND pm."userId" = :userId)`, { userId: user.id });
    if (search) rows.andWhere("strpos(lower(concat(p.title, ' ', p.summary)), lower(:search)) > 0", { search });
    if (status) rows.andWhere('p.status = :status', { status });
    const [data, total] = await rows.orderBy(`p.${sortBy}`, sortOrder).addOrderBy('p.id', 'ASC')
      .skip((page - 1) * limit).take(limit).getManyAndCount();
    return pageResult(data, total, query);
  }

  async detail(user: User, id: string) {
    const project = await this.access(user, id);
    const [members, counts, milestones] = await Promise.all([
      this.db.createQueryBuilder(ProjectMember, 'm')
        .leftJoin('m.user', 'u').addSelect(['u.id', 'u.firstName', 'u.lastName', 'u.department', 'u.isActive'])
        .where('m.projectId = :id', { id }).orderBy('m.role', 'ASC').addOrderBy('m.joinedAt', 'ASC').addOrderBy('m.userId', 'ASC').getMany(),
      this.db.createQueryBuilder(Task, 't').select('COUNT(*)', 'total')
        .addSelect('COUNT(*) FILTER (WHERE t.status = :done)', 'done')
        .where('t.projectId = :id', { id, done: TaskStatus.DONE }).getRawOne<{ total: string; done: string }>(),
      readMilestones(this.db.manager, project.id),
    ]);
    return { ...project, members, progress: progress(counts), milestones };
  }

  async update(manager: EntityManager, user: User, id: string, dto: UpdateProjectDto) {
    const project = await this.access(user, id, 'manage', manager, true);
    Object.assign(project, changedFields(dto));
    if (project.endDate < project.startDate) throw new BadRequestException('End date must be on or after the start date');
    return manager.save(Project, project);
  }

  async addMember(manager: EntityManager, user: User, id: string, dto: AddMemberDto) {
    const project = await this.access(user, id, 'manage', manager, true);
    const person = await manager.findOneBy(User, { id: dto.userId, isActive: true });
    if (!person) throw new NotFoundException('Active user not found');
    const key = { projectId: project.id, userId: person.id };
    if (await manager.existsBy(ProjectMember, key)) throw new ConflictException('This user is already on the team');
    const member = await manager.save(ProjectMember, manager.create(ProjectMember, { ...key, role: dto.role }));
    await this.notifications.create({
      userId: person.id, type: NotificationType.PROJECT_MEMBER_ADDED, title: 'Added to a project team',
      message: project.title, link: `/projects/${project.id}?tab=team`,
    }, manager);
    return member;
  }

  async updateMember(manager: EntityManager, user: User, id: string, userId: string, dto: MemberRoleDto) {
    const member = await this.manageMember(manager, user, id, userId);
    member.role = dto.role;
    return manager.save(ProjectMember, member);
  }

  async removeMember(manager: EntityManager, user: User, id: string, userId: string) {
    const member = await this.manageMember(manager, user, id, userId);
    await manager.update(Task, { projectId: member.projectId, assigneeId: member.userId }, { assigneeId: null });
    await manager.delete(ProjectMember, { projectId: member.projectId, userId: member.userId });
  }

  private async manageMember(manager: EntityManager, user: User, id: string, userId: string) {
    const project = await this.access(user, id, 'manage', manager, true);
    const member = await manager.findOneBy(ProjectMember, { projectId: project.id, userId });
    if (!member) throw new NotFoundException('Team member not found');
    if (member.role === MemberRole.LEAD) throw new ConflictException('The project lead cannot be removed or demoted');
    return member;
  }
}
