import { lazy, Suspense, useEffect } from 'react';
import { matchPath, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';
import { AuditLogsPage } from '../pages/analytics/AuditLogsPage';
import { DashboardPage } from '../pages/analytics/DashboardPage';
import { ProposalDetailPage } from '../pages/proposals/ProposalDetailPage';
import { ProposalFormPage } from '../pages/proposals/ProposalFormPage';
import { ProposalsPage } from '../pages/proposals/ProposalsPage';
import { ReviewQueuePage } from '../pages/proposals/ReviewQueuePage';
import { ProjectDetailPage } from '../pages/projects/ProjectDetailPage';
import { ProjectsPage } from '../pages/projects/ProjectsPage';
import { PublicationsPage } from '../pages/publications/PublicationsPage';
import { SupervisionPage } from '../pages/supervision/SupervisionPage';
import { AdminUsersPage } from '../pages/users/AdminUsersPage';
import { ProfilePage } from '../pages/users/ProfilePage';
import { ForbiddenPage } from '../pages/workspace/ForbiddenPage';
import { NotFoundPage } from '../pages/workspace/NotFoundPage';
import { navigation, proposalAuthors } from './navigation';
import { GuestRoute } from './GuestRoute';
import { ProtectedRoute } from './ProtectedRoute';
import { RoleRoute } from './RoleRoute';
import { SessionLoading } from './SessionLoading';

const DesignSystem = import.meta.env.DEV ? lazy(() => import('../pages/design-system/DesignSystem')) : null;

const workspacePages = { '/proposals': ProposalsPage, '/reviews': ReviewQueuePage, '/users': AdminUsersPage,
  '/projects': ProjectsPage, '/publications': PublicationsPage, '/audit': AuditLogsPage, '/supervision': SupervisionPage };

const titledPaths = {
  ...Object.fromEntries(navigation.flatMap(({ items }) => items.map(({ path, label }) => [path, label]))),
  '/login': 'Sign in', '/register': 'Create account', '/403': 'Access denied', '/profile': 'Profile',
  '/proposals/new': 'New proposal',
  ...(DesignSystem && { '/design-system': 'Design system' }),
};

const detailTitles = {
  '/profile/:id': 'Profile', '/proposals/:id/edit': 'Edit proposal', '/proposals/:id': 'Proposal', '/projects/:id': 'Project',
};

export function AppRoutes() {
  const { pathname } = useLocation();
  useEffect(() => {
    const path = pathname.replace(/\/$/, '') || '/dashboard';
    const detail = Object.entries(detailTitles).find(([pattern]) => matchPath(pattern, path))?.[1];
    const title = titledPaths[path] ?? detail ?? 'Page not found';
    document.title = `${title} · ResearchHub`;
  }, [pathname]);
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route element={<GuestRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/403" element={<ForbiddenPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/profile/:id" element={<ProfilePage />} />
          <Route path="/proposals/:id" element={<ProposalDetailPage />} />
          <Route path="/projects/:id" element={<ProjectDetailPage />} />
          <Route element={<RoleRoute roles={proposalAuthors} />}>
            <Route path="/proposals/new" element={<ProposalFormPage />} />
            <Route path="/proposals/:id/edit" element={<ProposalFormPage />} />
          </Route>
          {navigation.flatMap(({ items }) => items).filter(({ roles }) => roles).map((item) => {
            const Page = workspacePages[item.path];
            return (
              <Route key={item.path} element={<RoleRoute roles={item.roles} />}>
                <Route path={item.path} element={<Page />} />
              </Route>
            );
          })}
        </Route>
      </Route>
      {DesignSystem && <Route path="/design-system" element={<Suspense fallback={<SessionLoading />}><DesignSystem /></Suspense>} />}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
