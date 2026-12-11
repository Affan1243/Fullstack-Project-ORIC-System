import { Card } from './Card';
import { Skeleton } from './Skeleton';
import styles from './StatCard.module.css';

export function StatCard({ label, value, icon: Icon, detail, loading = false }) {
  return (
    <Card className={styles.stat}>
      <div className={styles.statHeading}>
        <h2>{label}</h2>
        {Icon && <span className={styles.statIcon}><Icon size={19} aria-hidden="true" /></span>}
      </div>
      {loading ? <><Skeleton width="5rem" height="1.75rem" /><Skeleton width="65%" height=".75rem" /></> : (
        <><div className={styles.statValue}>{value}</div>{detail && <p>{detail}</p>}</>
      )}
    </Card>
  );
}
