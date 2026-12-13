import { useEffect, useRef, useState } from 'react';
import { Bell, Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api, apiMessage } from '../../api/client';
import { queryPath, useRequest } from '../../hooks/useRequest';
import { formatDate } from '../../utils/format';
import { Button, ErrorNotice, Pagination, Skeleton, useToast } from '../ui';
import styles from './layout.module.css';

const pollInterval = 30000;

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const root = useRef(null);
  const toast = useToast();
  const count = useRequest('/notifications/unread-count', pollInterval);
  const unread = count.result?.data.count ?? 0;
  const list = useRequest(open ? queryPath('/notifications', { page, limit: 6 }) : null, pollInterval);
  const notifications = list.result?.data ?? [];

  useEffect(() => {
    if (!open) return;
    const dismiss = (event) => { if (!root.current?.contains(event.target)) setOpen(false); };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [open]);

  async function markRead(id, feedback = true) {
    if (busy) return;
    setBusy(true);
    try {
      await api.patch(id ? `/notifications/${id}/read` : '/notifications/read-all');
      count.reload();
      list.reload();
      if (feedback) toast(id ? 'Notification marked as read.' : 'All notifications marked as read.');
    } catch (error) { toast(apiMessage(error, 'Could not update notifications.'), 'error'); }
    finally { setBusy(false); }
  }

  return (
    <div className={styles.notifications} ref={root}
      onBlur={(event) => { if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
      onKeyDown={(event) => {
        if (open && event.key === 'Escape') { setOpen(false); root.current.querySelector('button').focus(); }
      }}>
      <Button variant="ghost" iconOnly aria-label={unread ? `Notifications (${unread} unread)` : 'Notifications'}
        aria-expanded={open} aria-controls={open ? 'workspace-notifications' : undefined}
        onClick={() => { if (!open) setPage(1); setOpen(!open); }}>
        <Bell size={19} aria-hidden="true" />
        {!!unread && <span className={styles.notificationCount} aria-hidden="true">{unread > 99 ? '99+' : unread}</span>}
      </Button>
      {open && <section className={styles.notificationPanel} id="workspace-notifications" aria-label="Notifications">
        <div className={styles.notificationHeading}>
          <strong>Notifications</strong>
          <Button size="sm" variant="ghost" disabled={!unread || busy} onClick={() => markRead()}>Mark all read</Button>
        </div>
        {list.error ? <div className={styles.notificationState}>
          <ErrorNotice>{list.error}</ErrorNotice><Button size="sm" variant="secondary" onClick={list.reload}>Try again</Button>
        </div> : list.loading ? <div className={styles.notificationState} role="status">
          <span className="sr-only">Loading notifications</span><Skeleton /><Skeleton width="72%" />
        </div> : !notifications.length ? <p className={styles.notificationState}>No notifications to show.</p> : <>
          <ul className={styles.notificationList}>
            {notifications.map((item) => (
              <li key={item.id}>
                <Link className={styles.notificationLink} to={item.link} onClick={() => {
                  setOpen(false);
                  if (!item.readAt) markRead(item.id, false);
                }}>
                  <span className={styles.notificationTitle}>
                    {!item.readAt && <><span className={styles.notificationDot} aria-hidden="true" /><span className="sr-only">Unread. </span></>}
                    <strong>{item.title}</strong>
                  </span>
                  <span>{item.message}</span>
                  <time dateTime={item.createdAt}>{formatDate(item.createdAt)}</time>
                </Link>
                {!item.readAt && <Button iconOnly size="sm" variant="ghost" aria-label={`Mark read: ${item.title}`}
                  disabled={busy} onClick={() => markRead(item.id)}><Check size={16} aria-hidden="true" /></Button>}
              </li>
            ))}
          </ul>
          {list.result.meta.totalPages > 1 && <div className={styles.notificationState}>
            <Pagination page={page} totalPages={list.result.meta.totalPages} onChange={setPage} />
          </div>}
        </>}
        {count.error && !list.error && <div className={styles.notificationState}>
          <ErrorNotice>Unread count unavailable.</ErrorNotice><Button size="sm" variant="secondary" onClick={count.reload}>Retry count</Button>
        </div>}
      </section>}
    </div>
  );
}
