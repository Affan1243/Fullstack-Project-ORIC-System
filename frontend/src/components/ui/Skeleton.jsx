import styles from './StatCard.module.css';

export function Skeleton({ width, height, className = '' }) {
  return <span aria-hidden="true" style={{ width, height }} className={`${styles.skeleton} ${className}`} />;
}
