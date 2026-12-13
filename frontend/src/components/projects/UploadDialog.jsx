import { useState } from 'react';
import { api, apiMessage } from '../../api/client';
import { Button, ErrorNotice, FileDropzone, Input, Modal, Textarea, useToast } from '../ui';
import styles from './projects.module.css';
import sharedStyles from '../ui/RequestState.module.css';

export function UploadDialog({ path, newVersion = false, onClose, onSaved }) {
  const [files, setFiles] = useState([]);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [changeNote, setChangeNote] = useState('');
  const [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  const toast = useToast();

  async function submit(event) {
    event.preventDefault();
    setAttempted(true);
    if (busy || !files.length || (!newVersion && (!title.trim() || !category.trim()))) return;
    setBusy(true);
    setFailure('');
    const body = new FormData();
    if (!newVersion) { body.append('title', title.trim()); body.append('category', category.trim()); }
    if (changeNote.trim()) body.append('changeNote', changeNote.trim());
    body.append('file', files[0]);
    try {
      await api.post(path, body);
      toast(newVersion ? 'Version uploaded.' : 'Document uploaded.');
      onSaved();
    } catch (error) {
      setFailure(apiMessage(error, 'Could not upload the file.'));
      setBusy(false);
    }
  }

  return (
    <Modal open title={newVersion ? 'Upload new version' : 'Upload document'} onClose={onClose} closeDisabled={busy}>
      <form className={sharedStyles.form} onSubmit={submit} noValidate>
        {failure && <ErrorNotice>{failure}</ErrorNotice>}
        {!newVersion && <>
          <Input label="Document title" maxLength={180} value={title} disabled={busy} onChange={(event) => setTitle(event.target.value)}
            error={attempted && !title.trim() ? 'Enter a title.' : undefined} />
          <Input label="Category" maxLength={80} value={category} disabled={busy} onChange={(event) => setCategory(event.target.value)}
            error={attempted && !category.trim() ? 'Enter a category.' : undefined} />
        </>}
        <fieldset disabled={busy} className={styles.uploadField}>
          <legend className="sr-only">Document file</legend>
          <FileDropzone files={files} onChange={setFiles} accept=".pdf,.docx,.xlsx,.pptx,.png,.jpg,.jpeg,.txt"
            maxBytes={10485760} helper="PDF, DOCX, XLSX, PPTX, PNG, JPG, or TXT · up to 10 MB" />
        </fieldset>
        {attempted && !files.length && <ErrorNotice>Choose a file to upload.</ErrorNotice>}
        <Textarea label="Change note" maxLength={2000} value={changeNote} disabled={busy} onChange={(event) => setChangeNote(event.target.value)} />
        <div className={sharedStyles.actions}>
          <Button type="submit" loading={busy}>{newVersion ? 'Upload version' : 'Upload document'}</Button>
          <Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
        </div>
      </form>
    </Modal>
  );
}
