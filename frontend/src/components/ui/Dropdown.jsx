import { useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import styles from './Dropdown.module.css';

export function Dropdown({ trigger, label, items }) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState();
  const button = useRef(null);
  const menu = useRef(null);
  const initialFocus = useRef(0);
  const menuId = useId();

  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const anchor = button.current.getBoundingClientRect();
      const { width, height } = menu.current.getBoundingClientRect();
      const left = Math.max(8, Math.min(anchor.right - width, window.innerWidth - width - 8));
      const top = anchor.bottom + height + 8 > window.innerHeight
        ? Math.max(8, anchor.top - height - 6) : anchor.bottom + 6;
      setPosition({ top, left });
    };
    const outside = (event) => {
      if (!button.current.contains(event.target) && !menu.current.contains(event.target)) setOpen(false);
    };
    const options = menu.current.querySelectorAll('[role="menuitem"]:not(:disabled)');
    options[initialFocus.current < 0 ? options.length - 1 : 0]?.focus({ preventScroll: true });
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    document.addEventListener('pointerdown', outside);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
      document.removeEventListener('pointerdown', outside);
    };
  }, [open]);

  const close = () => { setOpen(false); button.current.focus(); };
  const handleMenuKeys = (event) => {
    if (event.key === 'Escape') { event.preventDefault(); close(); return; }
    if (event.key === 'Tab') { close(); return; }
    const options = [...menu.current.querySelectorAll('[role="menuitem"]:not(:disabled)')];
    const current = options.indexOf(document.activeElement);
    const next = { ArrowDown: (current + 1) % options.length, ArrowUp: (current - 1 + options.length) % options.length, Home: 0, End: options.length - 1 }[event.key];
    if (typeof next === 'number') { event.preventDefault(); options[next]?.focus(); }
  };

  return (
    <>
      <button ref={button} type="button" className={styles.menuTrigger} aria-label={label}
        aria-haspopup="menu" aria-expanded={open} aria-controls={open ? menuId : undefined}
        onClick={() => { initialFocus.current = 0; setOpen((value) => !value); }}
        onKeyDown={(event) => {
          if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
          event.preventDefault();
          initialFocus.current = event.key === 'ArrowUp' ? -1 : 0;
          setOpen(true);
        }}>
        {trigger}
      </button>
      {open && createPortal(
        <div ref={menu} className={styles.menu} style={position} role="menu" id={menuId} aria-label={label}
          onKeyDown={handleMenuKeys} onBlur={(event) => {
            if (event.relatedTarget !== button.current && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
          }}>
          {items.map(({ label: itemLabel, icon: Icon, onSelect, disabled, danger }) => (
            <button key={itemLabel} type="button" role="menuitem" tabIndex={-1} disabled={disabled}
              className={danger ? styles.dangerItem : ''} onClick={() => { close(); onSelect(); }}>
              {Icon && <Icon size={17} aria-hidden="true" />}{itemLabel}
            </button>
          ))}
        </div>,
        document.body,
      )}
    </>
  );
}
