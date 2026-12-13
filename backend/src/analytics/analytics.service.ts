import { Injectable } from '@nestjs/common';
import { DataSource, ObjectLiteral, SelectQueryBuilder } from 'typeorm';
import { AuditQueryDto } from '../audit/dto/audit-query.dto';
import { AuditService } from '../audit/audit.service';
import { PaginationDto } from '../common/dto/pagination.dto';
import { NotificationsService } from '../notifications/notifications.service';
import { Project, ProjectStatus } from '../projects/entities/project.entity';
import { ProjectMember } from '../projects/entities/project-member.entity';
import { projectFundingTotals } from '../projects/project-funding-totals';
import { SupervisionService } from '../supervision/supervision.service';
import { Task, TaskStatus } from '../projects/entities/task.entity';
import { Proposal } from '../proposals/entities/proposal.entity';
import { Review } from '../proposals/entities/review.entity';
import { Publication } from '../publications/entities/publication.entity';
import { Role, User } from '../users/entities/user.entity';

type Bucket = { label: string; count: number };

const total = (rows: Bucket[]) => rows.reduce((sum, row) => sum + row.count, 0);

async function grouped<T extends ObjectLiteral>(query: SelectQueryBuilder<T>, expression: string) {
  const rows = await query.select(expression, 'label').addSelect('COUNT(*)', 'count')
    .groupBy(expression).orderBy(expression, 'ASC').getRawMany<{ label: string | number; count: string }>();
  return rows.map(({ label, count }) => ({ label: String(label), count: Number(count) }));
}

@Injectable()
export class AnalyticsService {
  constructor(
    private readonly db: DataSource,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
    private readonly supervision: SupervisionService,
  ) {}

  async dashboard(user: User) {
    const proposal = this.db.createQueryBuilder(Proposal, 'proposal');
    if (user.role === Role.REVIEWER) {
      proposal.innerJoin('proposal.reviews', 'assignment', 'assignment.reviewerId = :userId', { userId: user.id });
    } else if (user.role !== Role.ADMIN) {
      proposal.where('proposal.submittedById = :userId', { userId: user.id });
    }

    const [proposalsByStatus, proposalsPerMonth, recentActivity] = await Promise.all([
      grouped(proposal.clone(), 'proposal.status'),
      this.monthlySubmissions(proposal.clone()),
      this.activity(user),
    ]);
    const stats = { proposals: total(proposalsByStatus), activeProjects: 0, openTasks: 0, publications: 0, pendingReviews: 0 };
    const common = { stats, proposalsByStatus, proposalsPerMonth, recentActivity };
    if (user.role === Role.REVIEWER) {
      const reviewsByStatus = await grouped(
        this.db.createQueryBuilder(Review, 'review').where('review.reviewerId = :userId', { userId: user.id }),
        "CASE WHEN review.submittedAt IS NULL THEN 'Pending' ELSE 'Submitted' END",
      );
      stats.pendingReviews = reviewsByStatus.find(({ label }) => label === 'Pending')?.count ?? 0;
      return { ...common, reviewsByStatus, fundingByProject: [], publicationsPerYear: [], publicationsByTopic: [], tasksByStatus: [] };
    }

    const projects = this.projectScope(user);
    const tasks = projects.clone().innerJoin(Task, 'task', 'task.projectId = project.id');
    const publications = this.db.createQueryBuilder(Publication, 'publication');
    if (user.role !== Role.ADMIN) {
      publications.where(`publication.createdById = :userId OR EXISTS (
        SELECT 1 FROM publication_authors author
        WHERE author."publicationId" = publication.id AND author."userId" = :userId
      )`, { userId: user.id });
    }
    const [activeProjects, assigned, fundingByProject, publicationsPerYear, publicationsByTopic, tasksByStatus, supervision] = await Promise.all([
      projects.clone().andWhere('project.status = :active', { active: ProjectStatus.ACTIVE }).getCount(),
      tasks.clone().select('COUNT(*)', 'count').andWhere('task.assigneeId = :assignee AND task.status <> :done',
        { assignee: user.id, done: TaskStatus.DONE }).getRawOne<{ count: string }>(),
      projectFundingTotals(projects.clone()),
      grouped(publications.clone(), 'publication.year'),
      grouped(publications.clone(), "COALESCE(publication.topic, 'Unclassified')"),
      grouped(tasks.clone(), 'task.status'),
      user.role === Role.SUPERVISOR ? this.supervision.counts(user.id) : undefined,
    ]);
    stats.activeProjects = activeProjects;
    stats.openTasks = Number(assigned?.count ?? 0);
    stats.publications = total(publicationsPerYear);
    Object.assign(stats, supervision);
    return { ...common, reviewsByStatus: [], fundingByProject, publicationsPerYear, publicationsByTopic, tasksByStatus };
  }

  private projectScope(user: User) {
    const projects = this.db.createQueryBuilder(Project, 'project');
    if (user.role !== Role.ADMIN) {
      projects.innerJoin(ProjectMember, 'membership', 'membership.projectId = project.id AND membership.userId = :memberId',
        { memberId: user.id });
    }
    return projects;
  }

  private async monthlySubmissions(proposals: SelectQueryBuilder<Proposal>) {
    const today = new Date();
    const start = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 11, 1));
    const end = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + 1, 1));
    const expression = "TO_CHAR(proposal.submittedAt AT TIME ZONE 'UTC', 'YYYY-MM')";
    const rows = await grouped(proposals.andWhere('proposal.submittedAt >= :start AND proposal.submittedAt < :end', { start, end }), expression);
    const byMonth = new Map(rows.map(({ label, count }) => [label, count]));
    return Array.from({ length: 12 }, (_, index) => {
      const label = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + index, 1)).toISOString().slice(0, 7);
      return { label, count: byMonth.get(label) ?? 0 };
    });
  }

  private async activity(user: User) {
    if (user.role === Role.ADMIN) return (await this.audit.list(Object.assign(new AuditQueryDto(), { limit: 8 }))).data;
    return (await this.notifications.list(user.id, Object.assign(new PaginationDto(), { limit: 8 }))).data;
  }
}
