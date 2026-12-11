import styles from './Button.module.css';

export function Button({
  as: Element = 'button', size = 'md', variant = 'primary', loading = false, iconOnly = false,
  disabled, className = '', type = 'button', children, ...props
}) {
  return (
    <Element
      {...props}
      {...(Element === 'button' ? { type, disabled: disabled || loading } : {})}
      aria-busy={loading || undefined}
      className={`${styles.button} ${styles[variant]} ${styles[size]} ${iconOnly ? styles.icon : ''} ${className}`}
    >
      {loading && <span className={styles.spinner} aria-hidden="true" />}
      {children}
    </Element>
  );
}
