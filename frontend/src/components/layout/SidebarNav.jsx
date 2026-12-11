import { NavLink } from 'react-router-dom';
import styles from './layout.module.css';

export function SidebarNav({ groups, compact, onNavigate }) {
  return (
    <nav className={styles.navigation} aria-label="Workspace navigation">
      {groups.filter(({ items }) => items.length).map(({ label, items }) => (
        <div key={label} className={styles.navGroup}>
          <p className={compact ? 'sr-only' : styles.navLabel}>{label}</p>
          {items.map(({ path, label: name, icon: Icon }) => (
            <NavLink key={path} to={path} onClick={onNavigate} title={compact ? name : undefined}
              className={({ isActive }) => `${styles.navLink} ${isActive ? styles.active : ''}`}>
              <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
              <span className={compact ? 'sr-only' : undefined}>{name}</span>
            </NavLink>
          ))}
        </div>
      ))}
    </nav>
  );
}
