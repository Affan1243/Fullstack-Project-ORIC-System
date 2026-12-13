import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../api/client';
import { ProjectDocuments } from './ProjectDocuments';
import { ProjectFunding } from './ProjectFunding';
import { ProjectTeam } from './ProjectTeam';
import { ProjectFormDialog } from './ProjectFormDialog';
import { projectStatuses } from './projectOptions';
import { StatusBadge } from './StatusBadge';
import { ProjectMilestones } from './ProjectMilestones';
import { ProjectTasks } from './ProjectTasks';
import { PageHeading } from '../research/PageHeading';
import { Button, Tabs } from '../ui';
import { useAuth } from '../../hooks/useAuth';
import { ProjectOverview } from './ProjectOverview';
import { listPath } from './projectPaths';
import styles from './projects.module.css';
import sharedStyles from '../ui/RequestState.module.css';

const projectFields = [
  { name: 'title', label: 'Project title', maxLength: 180, wide: true },
  { name: 'summary', label: 'Summary', type: 'textarea', maxLength: 6000 },
  { name: 'startDate', label: 'Start date', type: 'date' },
  { name: 'endDate', label: 'End date', type: 'date' },
  { name: 'status', label: 'Project status', options: projectStatuses, wide: true },
];

const sections = [
  ['overview', 'Overview', ProjectOverview], ['team', 'Team', ProjectTeam], ['funding', 'Funding', ProjectFunding],
  ['milestones', 'Milestones', ProjectMilestones], ['tasks', 'Tasks', ProjectTasks],
  ['documents', 'Documents', ProjectDocuments],
];

export function ProjectDetail({ project, reload }) {
  const { user } = useAuth();
  const [query, setQuery] = useSearchParams();
  const [editing, setEditing] = useState(false);
  const canManage = user.role === 'ADMIN' || project.leadId === user.id;
  const canContribute = canManage || project.members.some(({ userId }) => userId === user.id);
  const selected = query.get('tab');
  const tab = sections.some(([value]) => value === selected) ? selected : 'overview';
  const tabs = sections.map(([value, label, Section]) => ({
    label, value, content: tab === value ? <Section project={project} canManage={canManage}
      canContribute={canContribute} reload={reload} /> : null,
  }));
  return (
    <>
      <PageHeading title={project.title} action={<div className={sharedStyles.actions}>
        <StatusBadge options={projectStatuses} value={project.status} />
        {canManage && <Button variant="secondary" onClick={() => setEditing(true)}>Edit project</Button>}
      </div>} />
      <div className={styles.tabs}><Tabs tabs={tabs} value={tab} label="Project sections"
        onChange={(value) => setQuery(value === 'overview' ? {} : { tab: value }, { replace: true })} /></div>
      {editing && <ProjectFormDialog title="Edit project" initial={project} fields={projectFields} submitLabel="Save project"
        success="Project updated." onClose={() => setEditing(false)}
        validate={({ startDate, endDate }) => startDate && endDate && endDate < startDate ? { endDate: 'End date must be on or after the start date.' } : {}
        }
        onSave={(body) => api.patch(`${listPath}/${project.id}`, body)}
        onSaved={() => { setEditing(false); reload(); }} />}
    </>
  );
}
