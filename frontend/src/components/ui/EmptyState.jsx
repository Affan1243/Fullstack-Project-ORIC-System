import { Inbox } from 'lucide-react';
import styles from './EmptyState.module.css';

export function EmptyState({ icon: Icon = Inbox, title, description, action }) {
  return (
    <div className={styles.empty}>
      <span className={styles.emptyIcon}><Icon size={24} aria-hidden="true" /></span>
      <h2>{title}</h2>
      {description && <p>{description}</p>}
      {action && <div>{action}</div>}
    </div>
  );
}
