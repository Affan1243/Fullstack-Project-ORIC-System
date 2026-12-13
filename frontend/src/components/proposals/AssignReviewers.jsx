import { useState } from 'react';
import { api, apiMessage } from '../../api/client';
import { queryPath, useRequest } from '../../hooks/useRequest';
import { RequestState } from '../research/RequestState';
import { Button, Checkbox, ErrorNotice, Input, Modal, Pagination, useToast } from '../ui';
import styles from './proposals.module.css';
import sharedStyles from '../ui/RequestState.module.css';

export function AssignReviewers({ proposal, onClose, onSaved }) {
  const [page, setPage] = useState(1);
  const [reviewerIds, setReviewerIds] = useState([]);
  const [dueDate, setDueDate] = useState('');
  const [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const toast = useToast();
  const request = useRequest(queryPath('/users', { role: 'REVIEWER', status: 'active', page, limit: 10 }));
  const results = request.result?.data.filter(({ id }) => id !== proposal.submittedById) ?? [];

  async function assign(event) {
    event.preventDefault();
    setAttempted(true);
    if (!reviewerIds.length || !dueDate || busy) return;
    setBusy(true);
    setError('');
    try {
      await api.post(`/proposals/${proposal.id}/assign-reviewers`, { reviewerIds, dueDate });
      toast('Reviewers assigned.');
      onSaved();
    } catch (failure) {
      setError(apiMessage(failure, 'Could not assign reviewers.'));
      setBusy(false);
    }
  }

  return (
    <Modal open title="Assign reviewers" onClose={onClose} closeDisabled={busy}>
      <form onSubmit={assign} noValidate className={sharedStyles.form}>
        {error && <ErrorNotice>{error}</ErrorNotice>}
        <RequestState request={request}>
          {results.length
            ? <fieldset className={styles.selection}>
              <legend>Active reviewers ({reviewerIds.length} selected)</legend>
              {results.map((reviewer) => (
                <div key={reviewer.id}>
                  <Checkbox label={`${reviewer.firstName} ${reviewer.lastName} · ${reviewer.email}`}
                    checked={reviewerIds.includes(reviewer.id)} disabled={busy}
                    onChange={(event) => setReviewerIds((ids) => event.target.checked
                      ? [...ids, reviewer.id] : ids.filter((id) => id !== reviewer.id))} />
                </div>
              ))}
            </fieldset>
            : <p className={sharedStyles.muted}>No eligible reviewers on this page.</p>}
          <Pagination page={page} totalPages={request.result?.meta.totalPages ?? 0} onChange={setPage} />
        </RequestState>
        {attempted && !reviewerIds.length && <ErrorNotice>Select at least one reviewer.</ErrorNotice>}
        <Input label="Review due date" type="date" value={dueDate} disabled={busy}
          onChange={(event) => setDueDate(event.target.value)} error={attempted && !dueDate ? 'Choose a due date.' : undefined} />
        <div className={sharedStyles.actions}>
          <Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" loading={busy}>Assign reviewers</Button>
        </div>
      </form>
    </Modal>
  );
}
