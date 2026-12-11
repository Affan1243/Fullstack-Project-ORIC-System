import styles from './design-system.module.css';

export function Section({ id, title, children }) {
  return (
    <section className={styles.section} id={id}>
      <h2>{title}</h2>
      {children}
    </section>
  );
}
