import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import { Button } from './Button';
import styles from './Dialog.module.css';

export function Dialog({ open, onClose, title, children, footer, drawer, closeDisabled = false }) {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const dismiss = () => { if (!closeDisabled) onClose(); };
  return (
    <dialog
      ref={dialogRef}
      className={`${styles.dialog} ${drawer ? styles.drawer : ''}`}
      aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); dismiss(); }}
      onClick={(event) => { if (event.target === event.currentTarget) dismiss(); }}
    >
      <div className={styles.dialogInner}>
        <header className={styles.dialogHeader}>
          <h2 id={titleId}>{title}</h2>
          <Button iconOnly variant="ghost" size="sm" aria-label="Close dialog" disabled={closeDisabled} onClick={dismiss}>
            <X size={19} aria-hidden="true" />
          </Button>
        </header>
        <div className={styles.dialogBody}>{children}</div>
        {footer && <footer className={styles.dialogFooter}>{footer}</footer>}
      </div>
    </dialog>
  );
}
