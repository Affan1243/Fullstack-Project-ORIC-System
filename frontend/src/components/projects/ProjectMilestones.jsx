import { useState } from 'react';
import { api } from '../../api/client';
import { formatDate } from '../../utils/format';
import { Button, Card, EmptyState } from '../ui';
import { milestoneStatuses } from './projectOptions';
import { Progress } from './Progress';
import { ProjectFormDialog } from './ProjectFormDialog';
import { ProjectRemoveDialog } from './ProjectRemoveDialog';
import { StatusBadge } from './StatusBadge';
import styles from './projects.module.css';
import sharedStyles from '../ui/RequestState.module.css';

const milestoneFields = [
  { name: 'title', label: 'Milestone title', maxLength: 180, wide: true },
  { name: 'description', label: 'Description', type: 'textarea', maxLength: 3000 },
  { name: 'dueDate', label: 'Due date', type: 'date' },
  { name: 'status', label: 'Milestone status', options: milestoneStatuses },
];

export function ProjectMilestones({ project, canManage, reload }) {
  const [editor, setEditor] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const path = `/projects/${project.id}/milestones`;
  return (
    <Card className={sharedStyles.stack}>
      <div className={styles.sectionHead}>
        <h2>Milestones</h2>
        {canManage && <Button onClick={() => setEditor({ status: 'PENDING' })}>Add milestone</Button>}
      </div>
      {project.milestones.length ? <ul className={styles.rows}>
        {project.milestones.map((milestone) => (
          <li className={sharedStyles.stack} key={milestone.id}>
            <div className={styles.sectionHead}>
              <div className={sharedStyles.actions}>
                <h3>{milestone.title}</h3><StatusBadge options={milestoneStatuses} value={milestone.status} />
              </div>
              {canManage && <div className={sharedStyles.actions}>
                <Button variant="secondary" size="sm" onClick={() => setEditor(milestone)}>Edit</Button>
                <Button variant="ghost" size="sm" onClick={() => setDeleting(milestone)}>Delete</Button>
              </div>}
            </div>
            <p className={sharedStyles.muted}>Due {formatDate(milestone.dueDate)}</p>
            <p className={sharedStyles.prose}>{milestone.description}</p>
            <Progress label="Milestone progress" percent={milestone.progress.percent}
              detail={`${milestone.progress.done} of ${milestone.progress.total} tasks done`} />
          </li>
        ))}
      </ul> : <EmptyState title="No milestones yet" description="Milestones will appear here when they are planned." />}
      {editor && <ProjectFormDialog title={editor.id ? 'Edit milestone' : 'Add milestone'} initial={editor} fields={milestoneFields}
        submitLabel="Save milestone" success={editor.id ? 'Milestone updated.' : 'Milestone added.'}
        onClose={() => setEditor(null)}
        onSave={(body) => editor.id ? api.patch(`${path}/${editor.id}`, body) : api.post(path, body)}
        onSaved={() => { setEditor(null); reload(); }} />}
      {deleting && <ProjectRemoveDialog title="Delete milestone" confirmLabel="Delete milestone" success="Milestone deleted."
        description={`Delete “${deleting.title}”? Its tasks will remain in the project.`}
        onClose={() => setDeleting(null)} onRemove={() => api.delete(`${path}/${deleting.id}`)}
        onSaved={() => { setDeleting(null); reload(); }} />}
    </Card>
  );
}
