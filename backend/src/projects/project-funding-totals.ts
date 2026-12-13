import { SelectQueryBuilder } from 'typeorm';
import { Expense } from './entities/expense.entity';
import { Grant } from './entities/grant.entity';
import { Project } from './entities/project.entity';

export async function projectFundingTotals(projects: SelectQueryBuilder<Project>) {
  const rows = await projects.innerJoin(Grant, 'grant', 'grant.projectId = project.id')
    .leftJoin((query) => query.from(Expense, 'expense').select('expense.grantId', 'grantId')
      .addSelect('SUM(expense.amount)', 'spent').groupBy('expense.grantId'), 'ledger', 'ledger."grantId" = grant.id')
    .select('project.id', 'projectId').addSelect('project.title', 'project')
    .addSelect('grant.currency', 'currency').addSelect('SUM(grant.amount)', 'granted')
    .addSelect('COALESCE(SUM(ledger.spent), 0)', 'spent')
    .groupBy('project.id').addGroupBy('grant.currency').orderBy('project.title', 'ASC').addOrderBy('grant.currency', 'ASC')
    .getRawMany<{ projectId: string; project: string; currency: string; granted: string; spent: string }>();
  return rows.map(({ granted, spent, ...row }) => ({ ...row, granted: Number(granted), spent: Number(spent) }));
}
