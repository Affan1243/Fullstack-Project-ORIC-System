import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronsUpDown, LogOut, Menu, PanelLeftClose, PanelLeftOpen, UserRound } from 'lucide-react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { roleLabels, visibleNavigation } from '../../routes/navigation';
import { Brand } from '../auth/Brand';
import { Avatar, Button, Drawer, Dropdown, useToast } from '../ui';
import { NotificationBell } from './NotificationBell';
import { SidebarNav } from './SidebarNav';
import styles from './layout.module.css';

export function AppShell() {
  const { user, role, logout } = useAuth();
  const toast = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const [compact, setCompact] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const groups = useMemo(() => visibleNavigation(role), [role]);
  const name = `${user.firstName} ${user.lastName}`;
  const current = groups.flatMap(({ items }) => items).find(({ path }) => path === location.pathname || location.pathname.startsWith(path + '/'));

  useEffect(() => {
    const layout = window.matchMedia('(min-width: 48rem)');
    const closeDrawer = (event) => { if (event.matches) setDrawerOpen(false); };
    layout.addEventListener('change', closeDrawer);
    return () => layout.removeEventListener('change', closeDrawer);
  }, []);

  async function signOut() {
    setSigningOut(true);
    try {
      await logout();
      toast('You signed out.');
    } catch {
      toast('Could not sign out. Please try again.', 'error');
      setSigningOut(false);
    }
  }

  return (
    <div className={`${styles.shell} ${compact ? styles.compact : ''}`}>
      <a href="#main-content" className={styles.skipLink}>Skip to content</a>
      <aside className={styles.sidebar}>
        <div className={styles.sidebarHead}><Brand compact={compact} /></div>
        <SidebarNav groups={groups} compact={compact} />
        <div className={styles.sidebarFoot}>
          <Button variant="ghost" iconOnly={compact} aria-label={compact ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!compact} onClick={() => setCompact(!compact)}>
            {compact ? <PanelLeftOpen size={18} /> : <><PanelLeftClose size={18} /> Collapse sidebar</>}
          </Button>
        </div>
      </aside>
      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title="ResearchHub">
        <SidebarNav groups={groups} onNavigate={() => setDrawerOpen(false)} />
      </Drawer>
      <div className={styles.workspace}>
        <header className={styles.topbar}>
          <Button variant="ghost" iconOnly aria-label="Open navigation" aria-expanded={drawerOpen} className={styles.mobileToggle}
            onClick={() => setDrawerOpen(true)}><Menu size={22} /></Button>
          <span className={styles.location}>{current?.label ?? 'Workspace'}</span>
          <div className={styles.topActions}>
            <NotificationBell key={user.id} />
            <Dropdown label={`Account menu for ${name}`} items={[
              { label: 'My profile', icon: UserRound, onSelect: () => navigate('/profile') },
              { label: signingOut ? 'Signing out…' : 'Sign out', icon: LogOut, danger: true, disabled: signingOut, onSelect: signOut },
            ]} trigger={
              <>
                <Avatar name={name} />
                <span className={styles.account}><strong>{name}</strong><span>{roleLabels[role]}</span></span>
                <ChevronsUpDown className={styles.accountChevron} size={15} aria-hidden="true" />
                <ChevronDown className={styles.mobileChevron} size={14} aria-hidden="true" />
              </>
            } />
          </div>
        </header>
        <main className={styles.content} id="main-content" tabIndex={-1}><Outlet /></main>
      </div>
    </div>
  );
}
