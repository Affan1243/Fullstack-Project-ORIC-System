import { useId, useRef } from 'react';
import styles from './Tabs.module.css';

export function Tabs({ tabs, value, onChange, label }) {
  const prefix = useId();
  const buttons = useRef([]);
  const active = tabs.findIndex((tab) => tab.value === value);
  const handleKeyDown = (event, index) => {
    const targets = { ArrowLeft: (index + tabs.length - 1) % tabs.length, ArrowRight: (index + 1) % tabs.length, Home: 0, End: tabs.length - 1 };
    const next = targets[event.key];
    if (typeof next !== 'number') return;
    event.preventDefault();
    onChange(tabs[next].value);
    buttons.current[next]?.focus();
  };
  return (
    <>
      <div role="tablist" aria-label={label} className={styles.tabs}>
        {tabs.map((tab, index) => (
          <button
            type="button" role="tab" key={tab.value} id={`${prefix}-tab-${index}`}
            aria-controls={`${prefix}-panel-${index}`} aria-selected={index === active} tabIndex={index === active ? 0 : -1}
            ref={(node) => { buttons.current[index] = node; }}
            onClick={() => onChange(tab.value)} onKeyDown={(event) => handleKeyDown(event, index)}
          >
            {tab.label}
          </button>
        ))}
      </div>
      {tabs.map((tab, index) => (
        <div key={tab.value} role="tabpanel" tabIndex={0} hidden={index !== active} id={`${prefix}-panel-${index}`}
          aria-labelledby={`${prefix}-tab-${index}`} className={styles.panel}>
          {tab.content}
        </div>
      ))}
    </>
  );
}
