import { useState } from 'react';
import { Button, ErrorNotice, FileDropzone } from '../ui';
import { pdfSizeLabel } from './proposalPaths';
import styles from '../ui/RequestState.module.css';
import proposalStyles from './proposals.module.css';

const maxBytes = 10 * 1024 * 1024;

export function ProposalPdfField({ proposal, files, onChange, onRemove, busy }) {
  const [replacing, setReplacing] = useState(false);
  const [error, setError] = useState('');

  function select(picked) {
    if (busy) return;
    const [file] = picked;
    if (file && (!file.name.toLowerCase().endsWith('.pdf') || !file.size)) {
      setError('Choose a non-empty file with a .pdf extension.');
      return;
    }
    setError('');
    onChange(picked);
  }

  return (
    <div className={styles.stack}>
      {proposal?.hasPdf && <div className={styles.documentMeta}>
        <p><strong>{proposal.pdfName}</strong></p>
        <p className={styles.muted}>{pdfSizeLabel(proposal.pdfSize)}</p>
        <div className={styles.actions}>
          <Button variant="secondary" size="sm" disabled={busy} onClick={() => setReplacing(true)}>Replace</Button>
          <Button variant="ghost" size="sm" disabled={busy} onClick={onRemove}>Remove</Button>
        </div>
      </div>}
      {(!proposal?.hasPdf || replacing || !!files.length) && <fieldset className={proposalStyles.dropzoneField} disabled={busy}>
        <legend className={styles.muted}>Proposal PDF</legend>
        <FileDropzone files={files} onChange={select} accept="application/pdf" maxBytes={maxBytes}
          helper="Choose one PDF file up to 10 MB." />
      </fieldset>}
      {error && <ErrorNotice>{error}</ErrorNotice>}
    </div>
  );
}
