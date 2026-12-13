import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { PaginationDto } from '../common/dto/pagination.dto';
import { pageResult } from '../common/pagination';
import { NotificationType } from '../notifications/entities/notification.entity';
import { NotificationsService } from '../notifications/notifications.service';
import { Role, User } from '../users/entities/user.entity';
import { Project } from './entities/project.entity';
import { ProjectMember } from './entities/project-member.entity';
import { CreateMilestoneDto } from './dto/create-milestone.dto';
import { CreateTaskDto } from './dto/create-task.dto';
import { TaskQueryDto } from './dto/task-query.dto';
import { UpdateMilestoneDto } from './dto/update-milestone.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { changedFields, ProjectsService, readMilestones } from './projects.service';
import { Milestone } from './entities/milestone.entity';
import { Task, TaskStatus } from './entities/task.entity';

@Injectable()
export class ProjectWorkService {
  constructor(
    private readonly db: DataSource,
    private readonly projects: ProjectsService,
    private readonly notifications: NotificationsService,
  ) {}

  async milestones(user: User, id: string, query: PaginationDto) {
    const { id: projectId } = await this.projects.access(user, id);
    const [data, total] = await Promise.all([
      readMilestones(this.db.manager, projectId, (query.page - 1) * query.limit, query.limit),
      this.db.getRepository(Milestone).countBy({ projectId }),
    ]);
    return pageResult(data, total, query);
  }

  async addMilestone(manager: EntityManager, user: User, id: string, dto: CreateMilestoneDto) {
    const project = await this.projects.access(user, id, 'manage', manager, true);
    this.assertNotPast(dto.dueDate);
    return manager.save(Milestone, manager.create(Milestone, { ...dto, projectId: project.id }));
  }

  async updateMilestone(manager: EntityManager, user: User, id: string, milestoneId: string, dto: UpdateMilestoneDto) {
    const milestone = await this.manageMilestone(manager, user, id, milestoneId);
    if (dto.dueDate && dto.dueDate !== milestone.dueDate) this.assertNotPast(dto.dueDate);
    return manager.save(Milestone, Object.assign(milestone, changedFields(dto)));
  }

  async removeMilestone(manager: EntityManager, user: User, id: string, milestoneId: string) {
    const milestone = await this.manageMilestone(manager, user, id, milestoneId);
    await manager.delete(Milestone, milestone.id);
  }

  async tasks(user: User, id: string, query: TaskQueryDto) {
    const { id: projectId } = await this.projects.access(user, id);
    const { status, assignee, priority, overdue, sortBy, sortOrder, page, limit } = query;
    const rows = this.db.createQueryBuilder(Task, 't').where('t.projectId = :projectId', { projectId });
    if (status) rows.andWhere('t.status = :status', { status });
    if (assignee) rows.andWhere('t.assigneeId = :assignee', { assignee: assignee.toLowerCase() === 'me' ? user.id : assignee });
    if (priority) rows.andWhere('t.priority = :priority', { priority });
    if (overdue !== undefined) {
      rows.andWhere('(t.status <> :done AND t.dueDate < CURRENT_DATE) = :overdue', {
        done: TaskStatus.DONE, overdue: overdue === 'true',
      });
    }
    const [data, total] = await rows.orderBy(`t.${sortBy}`, sortOrder).addOrderBy('t.id', 'ASC')
      .skip((page - 1) * limit).take(limit).getManyAndCount();
    return pageResult(data, total, query);
  }

  async addTask(manager: EntityManager, user: User, id: string, dto: CreateTaskDto) {
  const project = await this.projects.access(user, id, 'contribute', manager, true);
  this.assertNotPast(dto.dueDate);
  await this.validateTaskLinks(manager, project.id, dto);
  const task = await manager.save(Task, manager.create(Task, { ...dto, projectId: project.id }));
  await this.notifyAssignee(manager, project, task);
  return task;
  }

async updateTask(manager: EntityManager, user: User, id: string, taskId: string, dto: UpdateTaskDto) {
  const project = await this.projects.access(user, id, 'contribute', manager, true);
  const task = await this.findTask(manager, project.id, taskId);
  const changes = changedFields(dto);
  if (project.leadId !== user.id && user.role !== Role.ADMIN && Object.keys(changes).some((key) => key !== 'status')) {
    throw new ForbiddenException('Only the project lead or an administrator can edit task details');
  }
  if (dto.dueDate && dto.dueDate !== task.dueDate) this.assertNotPast(dto.dueDate);
  const previousAssignee = task.assigneeId;
  await this.validateTaskLinks(manager, project.id, dto);
  const saved = await manager.save(Task, Object.assign(task, changes));
  if (saved.assigneeId !== previousAssignee) await this.notifyAssignee(manager, project, saved);
  return saved;
  }

  async removeTask(manager: EntityManager, user: User, id: string, taskId: string) {
    const project = await this.projects.access(user, id, 'manage', manager, true);
    const task = await this.findTask(manager, project.id, taskId);
    await manager.delete(Task, task.id);
  }

  private assertNotPast(dueDate: string) {
  if (dueDate < new Date().toISOString().slice(0, 10)) throw new BadRequestException('Due date cannot be in the past');
  }

  private async manageMilestone(manager: EntityManager, user: User, id: string, milestoneId: string) {
    const project = await this.projects.access(user, id, 'manage', manager, true);
    const milestone = await manager.findOneBy(Milestone, { id: milestoneId, projectId: project.id });
    if (!milestone) throw new NotFoundException('Milestone not found');
    return milestone;
  }

  private async findTask(manager: EntityManager, projectId: string, id: string) {
    const task = await manager.findOneBy(Task, { id, projectId });
    if (!task) throw new NotFoundException('Task not found');
    return task;
  }

  private async validateTaskLinks(manager: EntityManager, projectId: string, { assigneeId, milestoneId }: UpdateTaskDto) {
    if (assigneeId && !(await manager.existsBy(ProjectMember, { projectId, userId: assigneeId }))) {
      throw new BadRequestException('The task assignee must be on the project team');
    }
    if (milestoneId && !(await manager.existsBy(Milestone, { projectId, id: milestoneId }))) {
      throw new BadRequestException('Select a milestone from this project');
    }
  }

  private async notifyAssignee(manager: EntityManager, project: Project, task: Task) {
    if (!task.assigneeId) return;
    await this.notifications.create({
      userId: task.assigneeId, type: NotificationType.TASK_ASSIGNED, title: 'Project task assigned',
      message: `${task.title} · ${project.title}`, link: `/projects/${project.id}?tab=tasks`,
    }, manager);
  }
}
