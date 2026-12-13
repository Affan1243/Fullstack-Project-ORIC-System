import { useState } from 'react';
import { AuditAction } from '../../../../backend/src/audit/audit-actions';
import { PageHeading } from '../../components/research/PageHeading';
import { readable } from '../../utils/format';
import { RequestState } from '../../components/research/RequestState';
import { Button, Card, ErrorNotice, Input, Select, Table } from '../../components/ui';
import { queryPath, useRequest } from '../../hooks/useRequest';
import { time, actorName, nameOf } from '../../components/analytics/RecentActivity';
import styles from '../../components/analytics/analytics.module.css';
import sharedStyles from '../../components/ui/RequestState.module.css';

const defaults = { userId: '', action: '', from: '', to: '', page: 1 };

const columns = [
  { key: 'createdAt', label: 'Date and time', render: (entry) => time(entry.createdAt) },
  { key: 'actor', label: 'Actor', render: actorName },
  { key: 'action', label: 'Action', render: (entry) => readable(entry.action) },
  { key: 'entityType', label: 'Entity' },
  { key: 'ip', label: 'IP address', render: (entry) => entry.ip || '—' },
  { key: 'details', label: 'Details', render: (entry) => entry.entityId || Object.keys(entry.metadata ?? {}).length ? (
    <details className={styles.logDetails}>
      <summary>View details</summary>
      {entry.entityId && <p>Record ID <code>{entry.entityId}</code></p>}
      {!!Object.keys(entry.metadata ?? {}).length && <pre>{JSON.stringify(entry.metadata, null, 2)}</pre>}
    </details>
  ) : '—' },
];

export function AuditLogsPage() {
  const [filters, setFilters] = useState(defaults);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const users = useRequest(queryPath('/users', { search: search.trim(), limit: 20 }));
  const accounts = users.result?.data ?? [];
  const options = selected && !accounts.some(({ id }) => id === selected.id) ? [selected, ...accounts] : accounts;
  const { from, to } = filters;
  const start = from && new Date(`${from}T00:00:00`);
  const end = to && new Date(`${to}T23:59:59.999`);
  const badDate = [start, end].some((value) => value && !Number.isFinite(+value));
  const dateError = badDate ? 'Enter a valid date.' : from && to && start > end ? 'The end date must be on or after the start date.' : '';
  const request = useRequest(dateError ? null : queryPath('/audit/logs', {
    ...filters, limit: 12, from: start ? start.toISOString() : '', to: end ? end.toISOString() : '',
  }));
  const setFilter = (name, value) => setFilters((current) => ({ ...current, [name]: value, page: 1 }));
  const change = (name) => (event) => setFilter(name, event.target.value);

  function clear() {
    setFilters(defaults);
    setSelected(null);
    setSearch('');
  }

  return (
    <div className={sharedStyles.page}>
      <PageHeading title="Audit logs" description="Review recorded actions across the workspace." />
      <Card className={sharedStyles.stack}>
        <div className={sharedStyles.filters}>
          <Input label="Find a user" type="search" value={search} maxLength={254} placeholder="Name or email" onChange={(event) => setSearch(event.target.value)} />
          <Select label="Filter by user" value={filters.userId} onChange={(event) => {
            setSelected(options.find(({ id }) => id === event.target.value) ?? null);
            setFilter('userId', event.target.value);
          }}>
            <option value="">All users</option>
            {options.map((account) => <option key={account.id} value={account.id}>{nameOf(account)} · {account.email}</option>)}
            {users.loading && <option disabled>Loading users…</option>}
            {!users.loading && !options.length && !users.error && <option disabled>No matching users</option>}
          </Select>
          <Select label="Filter by action" value={filters.action} onChange={change('action')}>
            <option value="">All actions</option>
            {Object.values(AuditAction).sort().map((action) => <option key={action} value={action}>{readable(action)}</option>)}
          </Select>
          <Input label="From" type="date" value={from} onChange={change('from')} />
          <Input label="To" type="date" value={to} onChange={change('to')} error={dateError || undefined} />
        </div>
        {users.error && <div className={sharedStyles.actions}><ErrorNotice>{users.error}</ErrorNotice><Button onClick={users.reload} variant="secondary">Retry user search</Button></div>}
        {!dateError && (request.error ? <RequestState request={request} /> : (
          <Table columns={columns} rows={request.result?.data ?? []} loading={request.loading} label="Audit logs"
            pagination={request.result?.meta} onPageChange={(page) => setFilters((current) => ({ ...current, page }))}
            emptyTitle="No audit entries match" emptyAction={<Button variant="secondary" onClick={clear}>Clear filters</Button>} />
        ))}
      </Card>
    </div>
  );
}
