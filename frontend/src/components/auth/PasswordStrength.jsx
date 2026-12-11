import { passwordChecks } from '../../utils/validation';
import styles from './auth.module.css';

export function PasswordStrength({ value }) {
  const score = passwordChecks(value).filter(Boolean).length;
  const status = ['Enter a password', 'Weak', 'Weak', 'Fair', 'Almost there', 'Strong'][score];
  return (
    <div className={styles.strength} data-score={score}>
      <div className={styles.strengthBars} aria-hidden="true">
        {Array.from({ length: 5 }, (_, index) => <span key={index} className={index < score ? styles.filled : ''} />)}
      </div>
      <span aria-live="polite">Password strength · {status}</span>
    </div>
  );
}
