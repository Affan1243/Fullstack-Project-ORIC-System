import { useState } from 'react';
import { X } from 'lucide-react';
import { api, apiMessage } from '../../api/client';
import { queryPath, useRequest } from '../../hooks/useRequest';
import { roleLabels } from '../../routes/navigation';
import { RequestState } from '../research/RequestState';
import { Button, ErrorNotice, Input, Modal, Pagination, Select, useToast } from '../ui';
import { memberRoles } from './projectOptions';
import { Options } from './Options';
import styles from '../ui/RequestState.module.css';

export function AddMemberDialog({ project, onClose, onSaved }) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [role, setRole] = useState('MEMBER');
  const [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  const toast = useToast();
  const request = useRequest(search.trim() ? queryPath('/users/lookup', { search: search.trim(), page, limit: 8 }) : null);
  const candidates = request.result?.data.filter((person) => !project.members.some((member) => member.userId === person.id)) ?? [];

  async function submit(event) {
    event.preventDefault();
    setAttempted(true);
    if (!selected || busy) return;
    setBusy(true);
    setFailure('');
    try {
      await api.post(`/projects/${project.id}/members`, { userId: selected.id, role });
      toast('Team member added.');
      onSaved();
    } catch (error) {
      setFailure(apiMessage(error, 'Could not add this member.'));
      setBusy(false);
    }
  }

  return (
    <Modal open title="Add team member" onClose={onClose} closeDisabled={busy}>
      <form className={styles.form} onSubmit={submit} noValidate>
        {failure && <ErrorNotice>{failure}</ErrorNotice>}
        {selected && (
          <section className={styles.stack} aria-label="Selected user">
            <h3>Selected user</h3>
            <ul className={styles.tags}>
              <li className={styles.tag}>{selected.name}
                <button type="button" aria-label={`Remove ${selected.name}`} disabled={busy} onClick={() => setSelected(null)}>
                  <X size={14} aria-hidden="true" />
                </button>
              </li>
            </ul>
          </section>
        )}
        <Input label="Search for a user" type="search" maxLength={120} value={search} disabled={busy || Boolean(selected)}
          placeholder="Name or department"
          error={attempted && !selected ? 'Choose a user.' : undefined}
          onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
        {!selected && search.trim() && <RequestState request={request}>
          {candidates.length ? <div className={styles.actions}>{candidates.map((person) => (
            <Button key={person.id} variant="secondary" size="sm" disabled={busy}
              onClick={() => { setSelected({ id: person.id, name: person.name }); setSearch(''); setPage(1); }}>
              Add {person.name} · {person.department || roleLabels[person.role]}
            </Button>
          ))}</div> : <p className={styles.muted}>No available users on this page.</p>}
          <Pagination page={page} totalPages={request.result?.meta.totalPages ?? 0} onChange={setPage} />
        </RequestState>}
        <Select label="Project role" value={role} disabled={busy} onChange={(event) => setRole(event.target.value)}>
          <Options values={memberRoles} />
        </Select>
        <div className={styles.actions}>
          <Button type="submit" disabled={!selected} loading={busy}>Add member</Button>
          <Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
        </div>
      </form>
    </Modal>
  );
}