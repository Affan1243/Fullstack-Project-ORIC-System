import { useId } from 'react';
import styles from './Field.module.css';

export function Field({ element: Element, label, helper, error, trailing, id: providedId, children, ...props }) {
  const generatedId = useId();
  const id = providedId ?? generatedId;
  const describedBy = [props['aria-describedby'], helper && `${id}-help`, error && `${id}-error`].filter(Boolean).join(' ');
  return (
    <div className={styles.field}>
      {label && <label className={styles.label} htmlFor={id}>{label}</label>}
      <div className={styles.controlWrap}>
        <Element
          {...props}
          id={id}
          aria-describedby={describedBy || undefined}
          aria-invalid={!!error || undefined}
          className={`${styles.control} ${trailing ? styles.hasTrailing : ''} ${props.className ?? ''}`}
        >
          {children}
        </Element>
        {trailing && <div className={styles.trailing}>{trailing}</div>}
      </div>
      {helper && <p id={`${id}-help`} className={styles.helper}>{helper}</p>}
      <p id={`${id}-error`} className={styles.fieldError} aria-live="polite">{error}</p>
    </div>
  );
}
