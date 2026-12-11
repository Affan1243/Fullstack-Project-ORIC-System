import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { CheckCircle2, CircleAlert, Info, X } from 'lucide-react';
import { Button } from './Button';
import styles from './ToastProvider.module.css';

const ToastContext = createContext(null);

const icons = { success: CheckCircle2, error: CircleAlert, info: Info };

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timers = useRef(new Map());
  const nextId = useRef(0);
  const dismiss = useCallback((id) => {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setToasts((items) => items.filter((item) => item.id !== id));
  }, []);
  const showToast = useCallback((message, tone = 'success') => {
    const id = ++nextId.current;
    setToasts((items) => [...items, { id, message, tone }]);
    timers.current.set(id, setTimeout(() => dismiss(id), 5500));
  }, [dismiss]);

  useEffect(() => {
    const activeTimers = timers.current;
    return () => { activeTimers.forEach(clearTimeout); activeTimers.clear(); };
  }, []);

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      <div className={styles.stack} aria-label="Status updates">
        {toasts.map(({ id, message, tone }) => {
          const Icon = icons[tone] ?? Info;
          return (
            <div key={id} className={`${styles.toast} ${styles[tone] ?? ''}`}>
              <Icon className={styles.symbol} size={19} aria-hidden="true" />
              <span role={tone === 'error' ? 'alert' : 'status'}>{message}</span>
              <Button variant="ghost" size="sm" iconOnly aria-label="Dismiss notification" onClick={() => dismiss(id)}><X size={15} /></Button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() { return useContext(ToastContext); }
