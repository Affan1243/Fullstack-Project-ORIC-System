import { CircleAlert } from 'lucide-react';
import styles from './EmptyState.module.css';

export function ErrorNotice({ children }) {
  return <div role="alert" className={styles.errorNotice}><CircleAlert size={17} aria-hidden="true" /><span>{children}</span></div>;
}
