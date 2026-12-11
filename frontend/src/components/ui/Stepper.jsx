import { Check } from 'lucide-react';
import styles from './Stepper.module.css';

export function Stepper({ steps, current }) {
  return (
    <ol className={styles.steps}>
      {steps.map((step, index) => (
        <li key={step.label} aria-current={index === current ? 'step' : undefined}>
          <span className={styles.stepMark} aria-hidden="true">
            {index < current ? <Check size={15} /> : index + 1}
          </span>
          <div>
            {index < current && <span className="sr-only">Completed. </span>}
            <strong>{step.label}</strong>
            {step.detail && <p>{step.detail}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
