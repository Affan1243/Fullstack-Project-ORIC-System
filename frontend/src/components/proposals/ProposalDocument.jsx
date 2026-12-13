import { useState } from 'react';
import { api } from '../../api/client';
import { Button, Card, useToast } from '../ui';
import { pdfPath, pdfSizeLabel } from './proposalPaths';
import styles from '../ui/RequestState.module.css';

export function ProposalDocument({ proposal }) {
  const [downloading, setDownloading] = useState(false);
  const toast = useToast();

  async function download() {
    setDownloading(true);
    try {
      const { data } = await api.get(pdfPath(proposal.id), { responseType: 'blob' });
      const href = URL.createObjectURL(data);
      const link = document.createElement('a');
      link.href = href;
      link.download = proposal.pdfName;
      link.click();
      setTimeout(() => URL.revokeObjectURL(href), 1000);
      toast('Download started.');
    } catch {
      toast('Could not download the proposal PDF.', 'error');
    } finally { setDownloading(false); }
  }

  return (
    <Card className={styles.stack}>
      <h2>Proposal document</h2>
      <div className={styles.documentMeta}>
        <p>{proposal.status === 'DRAFT' ? 'PDF attached to draft' : 'Submitted as a PDF'}</p>
        <p><strong>{proposal.pdfName}</strong></p>
        <p className={styles.muted}>{pdfSizeLabel(proposal.pdfSize)}</p>
      </div>
      <div><Button variant="secondary" onClick={download} loading={downloading}>Download</Button></div>
    </Card>
  );
}
