import { Injectable } from '@nestjs/common';
import { DataSource, IsNull } from 'typeorm';
import { PaginationDto } from '../common/dto/pagination.dto';
import { pageResult } from '../common/pagination';
import { Project } from '../projects/entities/project.entity';
import { Task, TaskStatus } from '../projects/entities/task.entity';
import { projectFundingTotals } from '../projects/project-funding-totals';
import { Proposal, ProposalStatus } from '../proposals/entities/proposal.entity';
import { Role, User } from '../users/entities/user.entity';
import { SupervisedProposalQueryDto } from './dto/supervised-proposal-query.dto';

@Injectable()
export class SupervisionService {
  constructor(private readonly db: DataSource) {}

  async proposals(user: User, query: SupervisedProposalQueryDto) {
    const rows = this.db.createQueryBuilder(Proposal, 'p')
      .leftJoin('p.submittedBy', 'owner').addSelect(['owner.id', 'owner.firstName', 'owner.lastName'])
      .where('p.supervisorId IS NOT NULL');
    if (user.role !== Role.ADMIN) rows.andWhere('p.supervisorId = :id', { id: user.id });
    if (query.status) rows.andWhere('p.status = :status', { status: query.status });
    const [data, total] = await rows.orderBy('p.endorsedAt', 'DESC', 'NULLS FIRST')
      .addOrderBy('p.updatedAt', 'DESC').addOrderBy('p.id', 'ASC')
      .skip((query.page - 1) * query.limit).take(query.limit).getManyAndCount();
    return pageResult(data, total, query);
  }

  async projects(user: User, query: PaginationDto) {
    const scope = this.db.createQueryBuilder(Project, 'project').where('project.supervisorId IS NOT NULL');
    if (user.role !== Role.ADMIN) scope.andWhere('project.supervisorId = :id', { id: user.id });
    const [projects, total] = await scope.clone().select(['project.id', 'project.title', 'project.status'])
      .orderBy('project.updatedAt', 'DESC').addOrderBy('project.id', 'ASC')
      .skip((query.page - 1) * query.limit).take(query.limit).getManyAndCount();
    if (!projects.length) return pageResult([], total, query);
    const ids = projects.map(({ id }) => id);
    const [taskCounts, funding] = await Promise.all([
      this.db.createQueryBuilder(Task, 't').select('t.projectId', 'projectId')
        .addSelect('COUNT(*)', 'total').addSelect('COUNT(*) FILTER (WHERE t.status = :done)', 'done')
        .addSelect('COUNT(*) FILTER (WHERE t.status <> :done AND t.dueDate < CURRENT_DATE)', 'overdue')
        .where('t.projectId IN (:...ids)', { ids, done: TaskStatus.DONE }).groupBy('t.projectId')
        .getRawMany<{ projectId: string; total: string; done: string; overdue: string }>(),
      projectFundingTotals(scope.andWhere('project.id IN (:...ids)', { ids })),
    ]);
    const byProject = new Map(taskCounts.map((row) => [row.projectId, row]));
    return pageResult(projects.map((project) => {
      const counts = byProject.get(project.id);
      return {
        ...project,
        progressPercent: counts ? Math.round(100 * Number(counts.done) / Number(counts.total)) : 0,
        overdueTasks: Number(counts?.overdue ?? 0),
        funding: funding.filter(({ projectId }) => projectId === project.id)
          .map(({ currency, granted, spent }) => ({ currency, granted, spent })),
      };
    }), total, query);
  }

  async counts(supervisorId: string) {
    const [pendingEndorsements, supervisedProjects] = await Promise.all([
      this.db.manager.countBy(Proposal, { supervisorId, status: ProposalStatus.SUBMITTED, endorsedAt: IsNull() }),
      this.db.manager.countBy(Project, { supervisorId }),
    ]);
    return { pendingEndorsements, supervisedProjects };
  }
}
