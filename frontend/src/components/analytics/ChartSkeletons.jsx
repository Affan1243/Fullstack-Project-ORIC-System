import { Card, Skeleton } from '../ui';
import styles from './analytics.module.css';
import sharedStyles from '../ui/RequestState.module.css';

export function ChartSkeletons({ reviewer }) {
  return (
    <div className={styles.charts} role="status">
      <span className="sr-only">Loading research charts</span>
      {Array.from({ length: reviewer ? 3 : 6 }, (_, index) => (
        <Card key={index} className={sharedStyles.stack}><Skeleton width="45%" /><Skeleton width="100%" height="15rem" /></Card>
      ))}
    </div>
  );
}
