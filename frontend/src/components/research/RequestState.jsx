import { Button, Card, EmptyState, ErrorNotice, Skeleton } from '../ui';
import styles from '../ui/RequestState.module.css';

export function RequestState({ request, children, missing = 'This record is unavailable', action }) {
  if (request.loading) {
    return (
      <Card className={styles.stack} role="status">
        <span className="sr-only">Loading</span>
        <Skeleton height="1.75rem" width="45%" /><Skeleton /><Skeleton width="80%" />
      </Card>
    );
  }
  if (request.status === 404) return <Card><EmptyState title={missing} description="Check the link or return to the list." action={action} /></Card>;
  if (request.error) {
    return (
      <div className={styles.stack}>
        <ErrorNotice>{request.error}</ErrorNotice>
        <div><Button variant="secondary" onClick={request.reload}>Try again</Button></div>
      </div>
    );
  }
  return children;
}
