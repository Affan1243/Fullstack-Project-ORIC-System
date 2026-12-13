import { useState } from 'react';
import { apiMessage } from '../../api/client';
import { ConfirmDialog, useToast } from '../ui';

export function ProjectRemoveDialog({ title, description, confirmLabel, success, onRemove, onClose, onSaved }) {
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  async function confirm() {
    setBusy(true);
    try {
      await onRemove();
      toast(success);
      onSaved();
    } catch (error) {
      toast(apiMessage(error, 'Could not remove this record.'), 'error');
      setBusy(false);
    }
  }
  return <ConfirmDialog open title={title} description={description} confirmLabel={confirmLabel}
    onClose={onClose} onConfirm={confirm} loading={busy} />;
}
