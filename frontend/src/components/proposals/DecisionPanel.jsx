import { useState } from 'react';
import { api, apiMessage } from '../../api/client';
import { Button, Card, ErrorNotice, Select, Textarea, useToast } from '../ui';
import styles from '../ui/RequestState.module.css';

export function DecisionPanel({ proposal, onSaved }) {
  const [status, setStatus] = useState('');
  const [note, setNote] = useState('');
  const [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const toast = useToast();
  const pending = !proposal.reviews.length || proposal.reviews.some((review) => !review.submittedAt);

  async function decide(event) {
    event.preventDefault();
    setAttempted(true);
    if (!status || !note.trim() || pending || busy) return;
    setBusy(true);
    setError('');
    try {
      await api.post(`/proposals/${proposal.id}/decision`, { status, decisionNote: note.trim() });
      toast('Proposal decision recorded.');
      onSaved();
    } catch (failure) {
      setError(apiMessage(failure, 'Could not record the decision.'));
      setBusy(false);
    }
  }

  return (
    <Card>
      <form className={styles.form} onSubmit={decide} noValidate>
        <h2>Proposal decision</h2>
        {pending && <div className={styles.stack}>
          <p className={styles.muted}>Every reviewer must submit before you can record a decision.</p>
          <div><Button size="sm" variant="secondary" onClick={onSaved}>Refresh reviews</Button></div>
        </div>}
        {error && <ErrorNotice>{error}</ErrorNotice>}
        <Select label="Decision" value={status} onChange={(event) => setStatus(event.target.value)} disabled={pending || busy}
          error={attempted && !status ? 'Choose a decision.' : undefined}>
          <option value="">Choose a decision</option>
          <option value="APPROVED">Approve</option>
          <option value="REJECTED">Reject</option>
          <option value="REVISION_REQUESTED">Request revision</option>
        </Select>
        <Textarea label="Decision note" value={note} onChange={(event) => setNote(event.target.value)} maxLength={3000}
          disabled={pending || busy} error={attempted && !note.trim() ? 'Enter a note for the proposal owner.' : undefined} />
        <div><Button type="submit" disabled={pending} loading={busy}>Record decision</Button></div>
      </form>
    </Card>
  );
}
