import {
  BookOpen, ClipboardCheck, FileText, FolderKanban, GraduationCap,
  LayoutDashboard, ScrollText, Users,
} from 'lucide-react';

export const roleLabels = {
  ADMIN: 'Administrator',
  SUPERVISOR: 'Supervisor',
  RESEARCHER: 'Researcher',
  REVIEWER: 'Reviewer',
};

const contributors = ['ADMIN', 'SUPERVISOR', 'RESEARCHER'];
export const proposalAuthors = contributors;

export const navigation = [
  {
    label: 'Workspace',
    items: [
      { path: '/dashboard', label: 'Overview', icon: LayoutDashboard },
      { path: '/proposals', label: 'Proposals', icon: FileText, roles: contributors },
      { path: '/supervision', label: 'Supervision', icon: GraduationCap, roles: ['SUPERVISOR'] },
      { path: '/reviews', label: 'Review queue', icon: ClipboardCheck, roles: ['REVIEWER'] },
      { path: '/projects', label: 'Projects', icon: FolderKanban, roles: Object.keys(roleLabels) },
      { path: '/publications', label: 'Publications', icon: BookOpen, roles: Object.keys(roleLabels) },
    ],
  },
  {
    label: 'Administration',
    items: [
      { path: '/users', label: 'Users', icon: Users, roles: ['ADMIN'] },
      { path: '/audit', label: 'Audit logs', icon: ScrollText, roles: ['ADMIN'] },
    ],
  },
];

export function visibleNavigation(role) {
  return navigation.map(({ label, items }) => ({ label, items: items.filter((item) => !item.roles || item.roles.includes(role)) }));
}
