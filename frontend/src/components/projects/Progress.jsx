import styles from './projects.module.css';
import sharedStyles from '../ui/RequestState.module.css';

export function Progress({ label, percent, detail }) {
  return (
    <div className={styles.progress}>
      <div><span>{label}</span><strong>{percent}%</strong></div>
      <progress aria-label={label} max={100} value={percent} />
      {detail && <p className={sharedStyles.muted}>{detail}</p>}
    </div>
  );
}
