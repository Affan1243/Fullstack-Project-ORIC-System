import styles from './Avatar.module.css';

export function Avatar({ name, src, size = 'md' }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
  return <span aria-hidden="true" className={`${styles.avatar} ${styles[size]}`}>
    {src ? <img src={src} alt="" /> : initials}
  </span>;
}
