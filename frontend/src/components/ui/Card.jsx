import styles from './StatCard.module.css';

export function Card({ as: Element = 'div', className = '', children, ...props }) {
  return <Element {...props} className={`${styles.card} ${className}`}>{children}</Element>;
}
