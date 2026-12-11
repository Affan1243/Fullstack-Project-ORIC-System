import { useState } from 'react';
import { Button, Card, ConfirmDialog, Drawer, FileDropzone, Modal, Stepper, useToast } from '../ui';
import { steps } from './examples';
import styles from './design-system.module.css';

export function OverlayExamples() {
  const toast = useToast();
  const [overlay, setOverlay] = useState('');
  const [files, setFiles] = useState([]);
  const close = () => setOverlay('');
  return (
    <Card className={styles.stack}>
      <h3>Dialogs and file selection</h3>
      <div className={styles.row}>
        <Button size="sm" variant="secondary" onClick={() => setOverlay('modal')}>Modal</Button>
        <Button size="sm" variant="secondary" onClick={() => setOverlay('drawer')}>Drawer</Button>
        <Button size="sm" variant="danger" onClick={() => setOverlay('confirm')}>Confirm dialog</Button>
      </div>
      <FileDropzone files={files} onChange={setFiles} accept=".pdf" maxBytes={10 * 1024 * 1024}
        helper="Choose or drop a PDF up to 10 MB." />
      <Modal open={overlay === 'modal'} onClose={close} title="Proposal preview"
        footer={<Button onClick={close}>Done</Button>}>
        <p>This proposal studies how extreme heat affects access to public green spaces.</p>
      </Modal>
      <Drawer open={overlay === 'drawer'} onClose={close} title="Review timeline">
        <Stepper steps={steps} current={1} />
      </Drawer>
      <ConfirmDialog open={overlay === 'confirm'} onClose={close} title="Remove the selected file?"
        description="The file will be cleared from this example." confirmLabel="Remove file"
        onConfirm={() => { setFiles([]); close(); toast('File selection cleared.'); }} />
    </Card>
  );
}
