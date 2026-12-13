import { useState } from 'react';
import { api } from '../../api/client';
import { queryPath, useRequest } from '../../hooks/useRequest';
import { formatDate } from '../../utils/format';
import { RequestState } from '../research/RequestState';
import { Button, Card, EmptyState, Pagination, Table } from '../ui';
import { grantStatuses } from './projectOptions';
import { money, today } from './projectFormat';
import { Progress } from './Progress';
import { ProjectFormDialog } from './ProjectFormDialog';
import { GrantCard } from './GrantCard';
import styles from './projects.module.css';
import sharedStyles from '../ui/RequestState.module.css';

const grantFields = [
  { name: 'funderName', label: 'Funder name', maxLength: 160, wide: true },
  { name: 'amount', label: 'Grant amount', type: 'number' },
  { name: 'currency', label: 'Currency', maxLength: 3, pattern: /^[A-Za-z]{3}$/, formatError: 'Use a three-letter currency code.' },
  { name: 'awardedDate', label: 'Awarded date', type: 'date' },
  { name: 'status', label: 'Grant status', options: grantStatuses },
];

const expenseFields = [
  { name: 'category', label: 'Category', maxLength: 80, wide: true },
  { name: 'amount', label: 'Expense amount', type: 'number' },
  { name: 'spentOn', label: 'Spent on', type: 'date' },
  { name: 'description', label: 'Description', type: 'textarea', maxLength: 2000 },
];

const expenseColumns = [
  { key: 'category', label: 'Category' },
  { key: 'description', label: 'Description' },
  { key: 'grant', label: 'Grant', render: ({ grant }) => grant.funderName },
  { key: 'amount', label: 'Amount', render: (expense) => <span className={styles.nowrap}>{money(expense.amount, expense.grant.currency)}</span> },
  { key: 'spentOn', label: 'Spent on', render: (expense) => formatDate(expense.spentOn) },
];

export function ProjectFunding({ project, canManage }) {
  const [grantPage, setGrantPage] = useState(1);
  const [expensePage, setExpensePage] = useState(1);
  const [dialog, setDialog] = useState(null);
  const path = `/projects/${project.id}`;
  const summary = useRequest(`${path}/funding-summary`);
  const grants = useRequest(queryPath(`${path}/grants`, { page: grantPage, limit: 6 }));
  const expenses = useRequest(queryPath(`${path}/expenses`, { page: expensePage, limit: 8 }));
  const rows = grants.result?.data ?? [];
  const totals = summary.result?.data.totals ?? [];
  const saved = () => {
    setDialog(null);
    summary.reload();
    grants.reload();
    expenses.reload();
  };

  return (
    <div className={sharedStyles.stack}>
      <div className={styles.sectionHead}>
        <h2>Funding</h2>
        {canManage && <Button onClick={() => setDialog({ type: 'grant' })}>Add grant</Button>}
      </div>
      <RequestState request={summary}>
        {totals.length > 0 && <div className={styles.cards}>{totals.map((total) => (
          <Card className={sharedStyles.stack} key={total.currency}>
            <h3>{total.currency} funding</h3>
            <dl className={sharedStyles.facts}>
              <div><dt>Granted</dt><dd>{money(total.granted, total.currency)}</dd></div>
              <div><dt>Spent</dt><dd>{money(total.spent, total.currency)}</dd></div>
              <div><dt>Remaining</dt><dd>{money(total.remaining, total.currency)}</dd></div>
            </dl>
            <Progress label="Funding spent" percent={Math.round(total.spent * 100 / total.granted)} />
          </Card>
        ))}</div>}
      </RequestState>
      <RequestState request={grants}>
        {rows.length ? <div className={styles.cards}>{rows.map((grant) =>
          <GrantCard key={grant.id} grant={grant} addExpense={canManage ? (record) => setDialog({ type: 'expense', grant: record }) : undefined} />,
        )}</div> : <Card><EmptyState title="No grants yet" description="Grants will appear here when they are recorded." /></Card>}
        <Pagination page={grantPage} totalPages={grants.result?.meta.totalPages ?? 0} onChange={setGrantPage} />
      </RequestState>
      <Card className={sharedStyles.stack}>
        <h2>Expenses</h2>
        {expenses.error ? <RequestState request={expenses} /> : (
          <Table columns={expenseColumns} rows={expenses.result?.data ?? []} label="Project expenses" loading={expenses.loading}
            pagination={expenses.result?.meta} onPageChange={setExpensePage}
            emptyTitle="No expenses yet" emptyDescription="Recorded spending across the project will appear here." />
        )}
      </Card>
      {dialog?.type === 'grant' && <ProjectFormDialog title="Add grant" submitLabel="Save grant" success="Grant added."
        fields={grantFields} initial={{ currency: 'USD', status: 'AWARDED', awardedDate: today() }}
        onClose={() => setDialog(null)} onSave={(body) => api.post(`${path}/grants`, body)}
        onSaved={() => { setGrantPage(1); saved(); }} />}
      {dialog?.type === 'expense' && <ProjectFormDialog title={`Add expense · ${dialog.grant.currency}`}
        submitLabel="Save expense" success="Expense added."
        fields={expenseFields} initial={{ spentOn: today() }}
        onClose={() => setDialog(null)} onSave={(body) => api.post(`${path}/grants/${dialog.grant.id}/expenses`, body)}
        onSaved={() => { setExpensePage(1); saved(); }} />}
    </div>
  );
}
