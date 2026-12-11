import { Orbit } from 'lucide-react';
import { Link } from 'react-router-dom';
import styles from './auth.module.css';

export function Brand({ to = '/dashboard', compact = false }) {
  return (
    <Link to={to} className={styles.brand} aria-label="ResearchHub home">
      <span className={styles.brandMark}><Orbit size={22} strokeWidth={1.8} aria-hidden="true" /></span>
      {!compact && <span>Research<span>Hub</span></span>}
    </Link>
  );
}
