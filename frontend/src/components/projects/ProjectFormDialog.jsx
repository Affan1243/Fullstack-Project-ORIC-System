import { useState } from 'react';
import { apiMessage } from '../../api/client';
import { Button, ErrorNotice, Input, Modal, Select, Textarea, useToast } from '../ui';
import { Options } from './Options';
import styles from './projects.module.css';
import sharedStyles from '../ui/RequestState.module.css';

export function ProjectFormDialog({ title, initial, fields, submitLabel, success, onClose, onSave, onSaved, validate }) {
  const [form, setForm] = useState(() => Object.fromEntries(fields.map(({ name }) => [name, String(initial[name] ?? '')])));
  const [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  const toast = useToast();
  const errors = {};

  for (const field of fields) {
    const { name, type, optional, pattern, formatError } = field;
    const value = form[name].trim();
    if (!value && !optional) errors[name] = 'This field is required.';
    else if (type === 'number' && (!/^\d+(?:\.\d{1,2})?$/.test(value) || Number(value) < 0.01 || Number(value) > 9999999999.99)) {
      errors[name] = 'Enter a positive amount with up to two decimals.';
    } else if (type === 'date' && !/^(?!0000)\d{4}-\d{2}-\d{2}$/.test(value)) errors[name] = 'Enter a valid date.';
    else if (pattern && !pattern.test(value)) errors[name] = formatError;
  }
  Object.assign(errors, validate?.(form));

  async function submit(event) {
    event.preventDefault();
    setAttempted(true);
    if (busy) return;
    const invalid = Object.keys(errors)[0];
    if (invalid) { event.currentTarget.elements[invalid]?.focus(); return; }
    const payload = Object.fromEntries(fields.map(({ name, type, optional }) => {
      const value = form[name].trim();
      return [name, type === 'number' ? Number(value) : optional && !value ? null : value];
    }));
    setBusy(true);
    setFailure('');
    try {
      await onSave(payload);
      toast(success);
      onSaved();
    } catch (error) {
      setFailure(apiMessage(error, 'Could not save this change.'));
      setBusy(false);
    }
  }

  return (
    <Modal open title={title} onClose={onClose} closeDisabled={busy}>
      <form className={sharedStyles.form} noValidate onSubmit={submit}>
        {failure && <ErrorNotice>{failure}</ErrorNotice>}
        <div className={styles.formFields}>
          {fields.map(({ name, label, options, type, maxLength, optional, wide }) => {
            const props = {
              name, label, value: form[name], disabled: busy, required: !optional,
              error: attempted ? errors[name] : undefined,
              onChange: (event) => setForm((current) => ({ ...current, [name]: event.target.value })),
            };
            return <div key={name} className={wide || type === 'textarea' ? styles.wide : undefined}>
              {options ? <Select {...props}><Options values={options} /></Select>
                : type === 'textarea' ? <Textarea {...props} maxLength={maxLength} />
                  : <Input {...props} type={type} maxLength={maxLength} step={type === 'number' ? '0.01' : undefined} />}
            </div>;
          })}
        </div>
        <div className={sharedStyles.actions}>
          <Button type="submit" loading={busy}>{submitLabel}</Button>
          <Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
        </div>
      </form>
    </Modal>
  );
}
