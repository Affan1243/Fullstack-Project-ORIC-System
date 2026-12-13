import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatDate } from '../../utils/format';
import { PageHeading } from '../../components/research/PageHeading';
import { RequestState } from '../../components/research/RequestState';
import { Badge, Button, Card, Table } from '../../components/ui';
import { queryPath, useRequest } from '../../hooks/useRequest';
import { detailPath } from '../../components/proposals/proposalPaths';
import styles from '../../components/ui/RequestState.module.css';

const queueColumns = [
  { key: 'title', label: 'Proposal', render: ({ proposal }) => <Link className={styles.cellLink} to={detailPath(proposal.id)}>{proposal.title}</Link> },
  { key: 'dueDate', label: 'Due date', render: (review) => formatDate(review.dueDate) },
  { key: 'status', label: 'Review status', render: (review) => (
    <Badge tone={review.submittedAt ? 'success' : 'warning'}>{review.submittedAt ? 'Submitted' : 'Pending'}</Badge>
  ) },
  { key: 'action', label: 'Action', render: ({ proposalId, submittedAt }) => (
    <Button size="sm" variant="secondary" as={Link} to={detailPath(proposalId)}>{submittedAt ? 'View review' : 'Write review'}</Button>
  ) },
];

export function ReviewQueuePage() {
  const [page, setPage] = useState(1);
  const request = useRequest(queryPath('/proposals/review-queue', { page, limit: 10 }));
  return (
    <div className={styles.page}>
      <PageHeading title="Review queue" description="Review assigned proposals and track your submissions." />
      <Card>
        {request.error ? <RequestState request={request} /> : (
          <Table columns={queueColumns} rows={request.result?.data ?? []} label="Review assignments" loading={request.loading}
            pagination={request.result?.meta} onPageChange={setPage}
            emptyTitle="No review assignments yet" emptyDescription="Proposals will appear here when an administrator assigns you a review." />
        )}
      </Card>
    </div>
  );
}
