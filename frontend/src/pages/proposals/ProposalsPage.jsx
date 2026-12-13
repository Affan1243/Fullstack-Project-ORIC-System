import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ProposalStatus, proposalStatuses } from '../../components/proposals/ProposalStatus';
import { formatDate } from '../../utils/format';
import { PageHeading } from '../../components/research/PageHeading';
import { RequestState } from '../../components/research/RequestState';
import { Button, Card, Input, Select, Table } from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { queryPath, useRequest } from '../../hooks/useRequest';
import { proposalAuthors } from '../../routes/navigation';
import { detailPath, proposalList } from '../../components/proposals/proposalPaths';
import styles from '../../components/ui/RequestState.module.css';

const defaultFilters = { search: '', status: '', department: '', sort: 'updatedAt:DESC', page: 1 };

export const amount = new Intl.NumberFormat(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const listColumns = [
  { key: 'title', label: 'Proposal', render: (proposal) => (
    <Link className={styles.cellLink} to={detailPath(proposal.id)}>{proposal.title}</Link>
  ) },
  { key: 'department', label: 'Department' },
  { key: 'status', label: 'Status', render: ({ status }) => <ProposalStatus status={status} /> },
  { key: 'requestedBudget', label: 'Requested budget', render: (proposal) => amount.format(proposal.requestedBudget) },
  { key: 'updatedAt', label: 'Updated', render: (proposal) => formatDate(proposal.updatedAt) },
];

export function ProposalsPage() {
  const { role } = useAuth();
  const [filters, setFilters] = useState(defaultFilters);
  const { sort, ...params } = filters;
  const [sortBy, sortOrder] = sort.split(':');
  const request = useRequest(queryPath(proposalList, { ...params, sortBy, sortOrder, limit: 10 }));
  const filter = (key) => (event) => setFilters((old) => ({ ...old, [key]: event.target.value, page: 1 }));
  const create = proposalAuthors.includes(role) ? <Button as={Link} to="/proposals/new">New proposal</Button> : undefined;
  const filtering = filters.search || filters.status || filters.department;

  return (
    <div className={styles.page}>
      <PageHeading title="Proposals" description="Track research submissions and decisions." action={create} />
      <Card className={styles.stack}>
        <div className={styles.filters}>
          <Input label="Search proposals" type="search" placeholder="Title or keyword" maxLength={180} value={filters.search} onChange={filter('search')} />
          <Select label="Filter by status" value={filters.status} onChange={filter('status')}>
            <option value="">All statuses</option>
            {Object.entries(proposalStatuses).map(([status, [label]]) => <option key={status} value={status}>{label}</option>)}
          </Select>
          <Input label="Filter by department" placeholder="Department name" maxLength={120} value={filters.department} onChange={filter('department')} />
          <Select label="Sort proposals" value={sort} onChange={filter('sort')}>
            <option value="updatedAt:DESC">Recently updated</option><option value="createdAt:DESC">Newest first</option>
            <option value="title:ASC">Title (A–Z)</option><option value="requestedBudget:DESC">Highest budget</option>
            <option value="requestedBudget:ASC">Lowest budget</option>
          </Select>
        </div>
        {request.error ? <RequestState request={request} /> : (
          <Table columns={listColumns} rows={request.result?.data ?? []} loading={request.loading} label="Proposals"
            pagination={request.result?.meta} onPageChange={(page) => setFilters((old) => ({ ...old, page }))}
            emptyTitle={filtering ? 'No matching proposals' : 'No proposals yet'}
            emptyDescription={filtering ? 'Adjust your search or filters.' : 'Proposals will appear here when they are created.'}
            emptyAction={filtering ? <Button variant="secondary" onClick={() => setFilters(defaultFilters)}>Clear filters</Button> : create} />
        )}
      </Card>
    </div>
  );
}
