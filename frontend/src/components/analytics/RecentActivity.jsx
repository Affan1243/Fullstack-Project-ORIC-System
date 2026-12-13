import { Activity } from 'lucide-react';
import { Link } from 'react-router-dom';
import { readable } from '../../utils/format';
import { Button, Card, EmptyState } from '../ui';
import styles from './analytics.module.css';
import sharedStyles from '../ui/RequestState.module.css';

const timestamp = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export const nameOf = (user) => `${user.firstName} ${user.lastName}`;

export const actorName = (entry) => entry.user ? nameOf(entry.user) : 'System';

export const time = (date) => <time className={styles.logTime} dateTime={date}>{timestamp.format(new Date(date))}</time>;

export function RecentActivity({ entries, admin }) {
  return (
    <Card as="section" className={sharedStyles.stack} aria-label="Recent activity">
      <header className={styles.activityTitle}>
        <h2>Recent activity</h2>
        {admin && <Button as={Link} to="/audit" variant="secondary" size="sm">View audit logs</Button>}
      </header>
      {entries.length ? <ul className={styles.activity}>
        {entries.map((entry) => (
          <li key={entry.id}>
            <div className={styles.activityText}>
              {admin ? <strong>{readable(entry.action)}</strong>
                : entry.link ? <Link to={entry.link} className={sharedStyles.cellLink}>{entry.title}</Link> : <strong>{entry.title}</strong>}
              <p className={sharedStyles.muted}>{admin ? `${actorName(entry)} · ${entry.entityType}` : entry.message}</p>
            </div>
            {time(entry.createdAt)}
          </li>
        ))}
      </ul> : <EmptyState icon={Activity} title="No recent activity" description="Workspace updates will appear here." />}
    </Card>
  );
}
