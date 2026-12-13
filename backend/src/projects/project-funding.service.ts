import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { PaginationDto } from '../common/dto/pagination.dto';
import { pageResult } from '../common/pagination';
import { User } from '../users/entities/user.entity';
import { Expense } from './entities/expense.entity';
import { Grant } from './entities/grant.entity';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { CreateGrantDto } from './dto/create-grant.dto';
import { ProjectsService } from './projects.service';

@Injectable()
export class ProjectFundingService {
  constructor(private readonly db: DataSource, private readonly projects: ProjectsService) {}

  async grants(user: User, id: string, query: PaginationDto) {
    const project = await this.projects.access(user, id);
    const [grants, total] = await this.db.getRepository(Grant).findAndCount({
      where: { projectId: project.id }, order: { awardedDate: 'DESC', id: 'ASC' },
      skip: (query.page - 1) * query.limit, take: query.limit,
    });
    const amounts = grants.length ? await this.db.createQueryBuilder(Expense, 'e')
      .select('e.grantId', 'grantId').addSelect('SUM(e.amount)', 'spent')
      .where('e.grantId IN (:...ids)', { ids: grants.map(({ id }) => id) })
      .groupBy('e.grantId').getRawMany<{ grantId: string; spent: string }>() : [];
    const spentByGrant = new Map(amounts.map((row) => [row.grantId, Number(row.spent)]));
    return pageResult(grants.map((grant) => ({ ...grant, spent: spentByGrant.get(grant.id) ?? 0 })), total, query);
  }

  async addGrant(manager: EntityManager, user: User, id: string, dto: CreateGrantDto) {
    const project = await this.projects.access(user, id, 'manage', manager);
    return manager.save(Grant, manager.create(Grant, { ...dto, projectId: project.id }));
  }

  async expenses(user: User, id: string, query: PaginationDto) {
    const project = await this.projects.access(user, id);
    const [data, total] = await this.db.createQueryBuilder(Expense, 'e')
      .innerJoin('e.grant', 'g').addSelect(['g.id', 'g.funderName', 'g.currency'])
      .where('g.projectId = :projectId', { projectId: project.id })
      .orderBy('e.spentOn', 'DESC').addOrderBy('e.id', 'ASC')
      .skip((query.page - 1) * query.limit).take(query.limit).getManyAndCount();
    return pageResult(data, total, query);
  }

  async addExpense(manager: EntityManager, user: User, id: string, grantId: string, dto: CreateExpenseDto) {
    const project = await this.projects.access(user, id, 'manage', manager);
    const grant = await manager.findOne(Grant, {
      where: { id: grantId, projectId: project.id }, lock: { mode: 'pessimistic_write' },
    });
    if (!grant) throw new NotFoundException('Grant not found');
    const [result] = await manager.query<{ fits: boolean }[]>(
      'SELECT COALESCE(SUM(amount), 0) + $1::numeric <= $2::numeric AS fits FROM expenses WHERE "grantId" = $3',
      [dto.amount, grant.amount, grant.id],
    );
    if (!result.fits) throw new ConflictException('This expense would exceed the grant budget');
    return manager.save(Expense, manager.create(Expense, { ...dto, grantId: grant.id, recordedById: user.id }));
  }

  async summary(user: User, id: string) {
    const project = await this.projects.access(user, id);
    const totals = await this.db.query<{ currency: string; granted: string; spent: string; remaining: string }[]>(
      `SELECT g.currency, SUM(g.amount) AS granted, SUM(spending.spent) AS spent,
         SUM(g.amount - spending.spent) AS remaining
       FROM grants g
       CROSS JOIN LATERAL (
         SELECT COALESCE(SUM(e.amount), 0) AS spent FROM expenses e WHERE e."grantId" = g.id
       ) spending
       WHERE g."projectId" = $1 GROUP BY g.currency ORDER BY g.currency`,
      [project.id],
    );
    return { totals: totals.map(({ currency, granted, spent, remaining }) => ({
      currency, granted: Number(granted), spent: Number(spent), remaining: Number(remaining),
    })) };
  }
}
