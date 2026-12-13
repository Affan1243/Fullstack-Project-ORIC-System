import { useState } from 'react';
import { Link } from 'react-router-dom';
import { fullName } from '../../components/projects/projectFormat';
import { Options } from '../../components/projects/Options';
import { projectStatuses } from '../../components/projects/projectOptions';
import { StatusBadge } from '../../components/projects/StatusBadge';
import { formatDate } from '../../utils/format';
import { PageHeading } from '../../components/research/PageHeading';
import { RequestState } from '../../components/research/RequestState';
import { Button, Card, Input, Select, Table } from '../../components/ui';
import { queryPath, useRequest } from '../../hooks/useRequest';
import { listPath } from '../../components/projects/projectPaths';
import styles from '../../components/ui/RequestState.module.css';

const initialFilters = { search: '', status: '', sort: 'updatedAt:DESC', page: 1 };

const columns = [
  { key: 'title', label: 'Project', render: (project) => (
    <Link className={styles.cellLink} to={`${listPath}/${project.id}`}>{project.title}</Link>
  ) },
  { key: 'status', label: 'Status', render: (project) => <StatusBadge options={projectStatuses} value={project.status} /> },
  { key: 'lead', label: 'Lead', render: (project) => fullName(project.lead) },
  { key: 'startDate', label: 'Starts', render: (project) => formatDate(project.startDate) },
  { key: 'endDate', label: 'Ends', render: (project) => formatDate(project.endDate) },
];

export function ProjectsPage() {
  const [filters, setFilters] = useState(initialFilters);
  const { sort, ...params } = filters;
  const [sortBy, sortOrder] = sort.split(':');
  const request = useRequest(queryPath(listPath, { ...params, sortBy, sortOrder, limit: 10 }));
  const filter = (name) => (event) => setFilters((previous) => ({ ...previous, [name]: event.target.value, page: 1 }));
  const filtering = filters.search || filters.status;
  return (
    <div className={styles.page}>
      <PageHeading title="Projects" description="Track research delivery, funding, and team activity." />
      <Card className={styles.stack}>
        <div className={styles.filters}>
          <Input label="Search projects" type="search" placeholder="Title or summary" maxLength={180} value={filters.search} onChange={filter('search')} />
          <Select label="Filter by status" value={filters.status} onChange={filter('status')}>
            <option value="">All statuses</option><Options values={projectStatuses} />
          </Select>
          <Select label="Sort projects" value={sort} onChange={filter('sort')}>
            <option value="updatedAt:DESC">Recently updated</option><option value="title:ASC">Title (A–Z)</option>
            <option value="startDate:DESC">Newest start</option><option value="endDate:ASC">Ending soonest</option>
          </Select>
        </div>
        {request.error ? <RequestState request={request} /> : <Table label="Projects" columns={columns}
          rows={request.result?.data ?? []} loading={request.loading} pagination={request.result?.meta}
          onPageChange={(page) => setFilters((previous) => ({ ...previous, page }))}
          emptyTitle={filtering ? 'No matching projects' : 'No projects yet'}
          emptyDescription={filtering ? 'Adjust the search or status filter.' : 'Approved proposals and team assignments appear here.'}
          emptyAction={filtering ? <Button variant="secondary" onClick={() => setFilters(initialFilters)}>Clear filters</Button> : undefined} />}
      </Card>
    </div>
  );
}
