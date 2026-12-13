import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, apiMessage } from '../../api/client';
import { Avatar, Badge, Button, Card, EmptyState, Select, useToast } from '../ui';
import { fullName } from './projectFormat';
import { memberRoles } from './projectOptions';
import { Options } from './Options';
import { ProjectRemoveDialog } from './ProjectRemoveDialog';
import { StatusBadge } from './StatusBadge';
import { AddMemberDialog } from './AddMemberDialog';
import styles from './projects.module.css';
import sharedStyles from '../ui/RequestState.module.css';

export function ProjectTeam({ project, canManage, reload }) {
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const memberPath = (userId) => `/projects/${project.id}/members/${userId}`;

  async function changeRole(member, role) {
    setBusy(true);
    try {
      await api.patch(memberPath(member.userId), { role });
      toast('Project role updated.');
      reload();
    } catch (error) { toast(apiMessage(error, 'Could not update the project role.'), 'error'); }
    finally { setBusy(false); }
  }

  return (
    <Card className={sharedStyles.stack}>
      <div className={styles.sectionHead}>
        <h2>Project team</h2>
        {canManage && <Button onClick={() => setAdding(true)}>Add team member</Button>}
      </div>
      {project.members.length ? <ul className={styles.rows}>
        {project.members.map((member) => (
          <li className={styles.sectionHead} key={member.userId}>
            <div className={sharedStyles.person}>
              <Avatar size="sm" name={fullName(member.user)} />
              <div>
                <Link className={sharedStyles.cellLink} to={`/profile/${member.userId}`}>{fullName(member.user)}</Link>
                {member.user.department && <p className={sharedStyles.muted}>{member.user.department}</p>}
                {!member.user.isActive && <Badge>Inactive</Badge>}
              </div>
            </div>
            {member.role === 'LEAD' ? <Badge tone="primary">Lead</Badge> : canManage ? (
              <div className={sharedStyles.actions}>
                <div className={sharedStyles.cellControls}><Select aria-label={`Project role for ${fullName(member.user)}`}
                  value={member.role} disabled={busy} onChange={(event) => changeRole(member, event.target.value)}>
                  <Options values={memberRoles} />
                </Select></div>
                <Button size="sm" variant="secondary" onClick={() => setRemoving(member)} disabled={busy}>Remove</Button>
              </div>
            ) : <StatusBadge options={memberRoles} value={member.role} />}
          </li>
        ))}
      </ul> : <EmptyState title="No team members" />}
      {adding && <AddMemberDialog project={project} onClose={() => setAdding(false)} onSaved={() => { setAdding(false); reload(); }} />}
      {removing && <ProjectRemoveDialog title="Remove team member" confirmLabel="Remove member" success="Team member removed."
        description={`${fullName(removing.user)} will lose project access and their tasks will become unassigned.`}
        onClose={() => setRemoving(null)} onRemove={() => api.delete(memberPath(removing.userId))}
        onSaved={() => { setRemoving(null); reload(); }} />}
    </Card>
  );
}
