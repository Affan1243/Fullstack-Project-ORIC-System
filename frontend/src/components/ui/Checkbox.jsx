import { useId } from 'react';
import styles from './Field.module.css';

export function Checkbox({ label, helper, error, id: providedId, ...props }) {
  const generatedId = useId();
  const id = providedId ?? generatedId;
  const description = [helper && `${id}-help`, error && `${id}-error`].filter(Boolean).join(' ');
  return (
    <div>
      <label className={styles.checkbox} htmlFor={id}>
        <input {...props} id={id} type="checkbox" aria-invalid={!!error || undefined} aria-describedby={description || undefined} />
        <span>{label}</span>
      </label>
      {helper && <p id={`${id}-help`} className={styles.helper}>{helper}</p>}
      {error && <p id={`${id}-error`} className={styles.fieldError}>{error}</p>}
    </div>
  );
}
