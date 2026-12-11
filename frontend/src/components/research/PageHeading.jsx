import styles from '../ui/RequestState.module.css';

export function PageHeading({ title, description, action }) {
  return (
    <header className={styles.pageHeading}>
      <div><h1>{title}</h1>{description && <p>{description}</p>}</div>
      {action}
    </header>
  );
}
