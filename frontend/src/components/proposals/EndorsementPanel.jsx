import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, apiMessage } from '../../api/client';
import { formatDate } from '../../utils/format';
import { Button, Card, ErrorNotice, Textarea, useToast } from '../ui';
import { EndorsementBadge } from './EndorsementBadge';
import { detailPath } from './proposalPaths';
import styles from '../ui/RequestState.module.css';

export function EndorsementPanel({ proposal, canEndorse, onSaved }) {
  const [note, setNote] = useState('');
  const [noteError, setNoteError] = useState('');
  const [pending, setPending] = useState('');
  const [error, setError] = useState('');
  const toast = useToast();

  async function act(action) {
    const clean = note.trim();
    setError('');
    if (action === 'return' && !clean) {
      setNoteError('Add a note to explain the requested changes.');
      return;
    }
    setPending(action);
    try {
      await api.post(`${detailPath(proposal.id)}/${action}`, clean ? { note: clean } : {});
      toast(action === 'endorse' ? 'Proposal endorsed.' : 'Proposal returned for revision.');
      onSaved();
    } catch (failure) {
      setError(apiMessage(failure, 'Could not save the endorsement.'));
      setPending('');
    }
  }

  return (
    <Card className={styles.stack}>
      <div className={styles.actions}><h2>Supervisor endorsement</h2><EndorsementBadge proposal={proposal} /></div>
      {proposal.supervisor && <Link to={`/profile/${proposal.supervisorId}`}>{proposal.supervisor.firstName} {proposal.supervisor.lastName}</Link>}
      {proposal.endorsedAt && <p className={styles.muted}>{formatDate(proposal.endorsedAt)}</p>}
      {proposal.endorsementNote && <p className={styles.prose}>{proposal.endorsementNote}</p>}
      {canEndorse && <>
        <Textarea label="Supervisor note" helper="A note is required when returning a proposal." maxLength={3000}
          value={note} disabled={!!pending} error={noteError || undefined}
          onChange={(event) => { setNote(event.target.value); setNoteError(''); }} />
        {error && <ErrorNotice>{error}</ErrorNotice>}
        <div className={styles.actions}>
          <Button disabled={!!pending || !!proposal.endorsedAt} loading={pending === 'endorse'} onClick={() => act('endorse')}>Endorse</Button>
          <Button disabled={!!pending} loading={pending === 'return'} variant="secondary" onClick={() => act('return')}>Return</Button>
        </div>
      </>}
    </Card>
  );
}
