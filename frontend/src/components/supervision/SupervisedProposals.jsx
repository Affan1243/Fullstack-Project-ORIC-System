import { useState } from 'react';
import { Link } from 'react-router-dom';
import { queryPath, useRequest } from '../../hooks/useRequest';
import { EndorsementBadge } from '../proposals/EndorsementBadge';
import { detailPath } from '../proposals/proposalPaths';
import { ProposalStatus, proposalStatuses } from '../proposals/ProposalStatus';
import { RequestState } from '../research/RequestState';
import { Button, Card, Select, Table } from '../ui';
import styles from './supervision.module.css';
import sharedStyles from '../ui/RequestState.module.css';

const columns = [
  { key: 'title', label: 'Proposal', render: ({ id, title }) => <Link className={sharedStyles.cellLink} to={detailPath(id)}>{title}</Link> },
  { key: 'author', label: 'Author', render: ({ submittedBy }) => `${submittedBy.firstName} ${submittedBy.lastName}` },
  { key: 'status', label: 'Status', render: ({ status }) => <ProposalStatus status={status} /> },
  { key: 'endorsement', label: 'Endorsement', render: (proposal) => <EndorsementBadge proposal={proposal} /> },
];

export function SupervisedProposals() {
  const [status, setStatus] = useState('SUBMITTED');
  const [page, setPage] = useState(1);
  const request = useRequest(queryPath('/supervision/proposals', { status, page, limit: 10 }));
  function filter(value) {
    setStatus(value);
    setPage(1);
  }
  return (
    <Card className={sharedStyles.stack}>
      <div className={styles.filter}><Select label="Filter by status" value={status} onChange={(event) => filter(event.target.value)}>
        <option value="">All statuses</option>
        {Object.entries(proposalStatuses).map(([value, [label]]) => <option key={value} value={value}>{label}</option>)}
      </Select></div>
      {request.error ? <RequestState request={request} /> : <Table columns={columns} rows={request.result?.data ?? []}
        loading={request.loading} label="Supervised proposals" pagination={request.result?.meta} onPageChange={setPage}
        emptyTitle={status === 'SUBMITTED' ? 'No submitted proposals' : 'No proposals match'}
        emptyDescription="Proposals assigned to you appear here."
        emptyAction={status && <Button variant="secondary" onClick={() => filter('')}>Show all statuses</Button>} />}
    </Card>
  );
}
