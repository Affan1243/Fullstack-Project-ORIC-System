import { lazy, Suspense } from 'react';
import { BookOpen, ClipboardCheck, FileText, FolderKanban, ListTodo } from 'lucide-react';
import { PageHeading } from '../../components/research/PageHeading';
import { RequestState } from '../../components/research/RequestState';
import { StatCard } from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { useRequest } from '../../hooks/useRequest';
import { ChartSkeletons } from '../../components/analytics/ChartSkeletons';
import { RecentActivity } from '../../components/analytics/RecentActivity';
import styles from '../../components/analytics/analytics.module.css';
import sharedStyles from '../../components/ui/RequestState.module.css';

const DashboardCharts = lazy(() => import('../../components/analytics/DashboardCharts'));

const number = new Intl.NumberFormat();

const researchStats = [
  ['proposals', 'Proposals', FileText],
  ['activeProjects', 'Active projects', FolderKanban],
  ['openTasks', 'My open tasks', ListTodo],
  ['publications', 'Publications', BookOpen],
];

const reviewStats = [
  ['proposals', 'Assigned proposals', FileText],
  ['pendingReviews', 'Pending reviews', ClipboardCheck],
];

const supervisionStats = [
  ['pendingEndorsements', 'Pending endorsements', ClipboardCheck],
  ['supervisedProjects', 'Supervised projects', FolderKanban],
];

const scope = {
  ADMIN: 'Research activity across the workspace.',
  REVIEWER: 'Proposal activity and progress for your assigned reviews.',
  SUPERVISOR: 'Your research activity, pending endorsements, and supervised projects.',
  RESEARCHER: 'Your proposals, project activity, and publications.',
};

export function DashboardPage() {
  const { user, role } = useAuth();
  const request = useRequest('/analytics/dashboard');
  const data = request.result?.data;
  const reviewer = role === 'REVIEWER';
  const metrics = reviewer ? reviewStats : role === 'SUPERVISOR' ? [...researchStats, ...supervisionStats] : researchStats;

  return (
    <div className={sharedStyles.page}>
      <PageHeading title={`Overview · ${user.firstName}`} description={scope[role]} />
      {(data || request.loading) && (
        <section className={styles.stats} aria-label="Research metrics" aria-busy={request.loading}>
          {metrics.map(([key, label, icon]) => (
            <StatCard key={key} label={label} icon={icon} value={number.format(data?.stats[key] ?? 0)} loading={request.loading} />
          ))}
        </section>
      )}
      {request.loading ? <ChartSkeletons reviewer={reviewer} /> : (
        <RequestState request={request}>
          {data && <>
            <Suspense fallback={<ChartSkeletons reviewer={reviewer} />}><DashboardCharts data={data} reviewer={reviewer} /></Suspense>
            <RecentActivity admin={role === 'ADMIN'} entries={data.recentActivity} />
          </>}
        </RequestState>
      )}
    </div>
  );
}
