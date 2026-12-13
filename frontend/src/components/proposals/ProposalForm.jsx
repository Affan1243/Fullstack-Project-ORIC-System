import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, apiMessage } from '../../api/client';
import { TagsInput } from '../research/TagsInput';
import { TopicSuggestions } from '../research/TopicSuggestions';
import { useAuth } from '../../hooks/useAuth';
import { Button, Card, ErrorNotice, Input, Textarea, useToast } from '../ui';
import { detailPath, pdfPath, proposalList, writtenFields } from './proposalPaths';
import { ProposalPdfField } from './ProposalPdfField';
import { SupervisorSelect } from './SupervisorSelect';
import styles from '../ui/RequestState.module.css';

const initialFields = { title: '', department: '', abstract: '', objectives: '', methodology: '', requestedBudget: '', durationMonths: '', keywords: [], topic: null, supervisorId: '' };

export const fieldLabels = { title: 'Title', department: 'Department', abstract: 'Abstract', objectives: 'Objectives', methodology: 'Methodology' };

export function ProposalForm({ proposal }) {
  const { role } = useAuth();
  const needsSupervisor = role === 'RESEARCHER';
  const [form, setForm] = useState(() => proposal ? Object.fromEntries(Object.keys(initialFields)
    .map((key) => [key, ['durationMonths', 'requestedBudget'].includes(key) ? String(proposal[key])
      : proposal[key] ?? initialFields[key]])) : initialFields);
  const [saved, setSaved] = useState(proposal);
  const [pdfMode, setPdfMode] = useState(!!proposal?.hasPdf);
  const [files, setFiles] = useState([]);
  const [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const toast = useToast();
  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const budget = Number(form.requestedBudget);
  const duration = Number(form.durationMonths);
  const errors = {};
  for (const key of ['title', 'department']) {
    if (!form[key].trim()) errors[key] = `Enter the ${fieldLabels[key].toLowerCase()}.`;
  }
  if (!pdfMode) for (const key of writtenFields) {
    if (form[key].trim() && !/\p{L}/u.test(form[key])) errors[key] = `${fieldLabels[key]} must contain letters.`;
  }
  if (!/^\d+(?:\.\d{1,2})?$/.test(form.requestedBudget) || budget < 0.01 || budget > 9999999999.99) {
    errors.requestedBudget = 'Enter a positive amount with up to two decimal places.';
  }
  if (!Number.isInteger(duration) || duration < 1 || duration > 60) errors.durationMonths = 'Enter a whole number from 1 to 60.';
  if (needsSupervisor && !form.supervisorId) errors.supervisorId = 'Choose a supervisor.';
  const field = (key, required = true) => ({
    name: key, value: form[key], disabled: busy, required,
    error: attempted ? errors[key] : undefined, onChange: (event) => set(key, event.target.value),
  });

  async function save(event) {
    event.preventDefault();
    setAttempted(true);
    if (busy) return;
    const invalid = Object.keys(errors).find((key) => errors[key]);
    if (invalid) { event.currentTarget.elements[invalid]?.focus(); return; }
    setBusy(true);
    setError('');
    const { supervisorId, ...fields } = form;
    const body = { ...fields, requestedBudget: budget, durationMonths: duration, ...(needsSupervisor ? { supervisorId } : {}) };
    for (const key of writtenFields) body[key] = pdfMode ? null : fields[key].trim() || null;
    let savedFields = false;
    try {
      const response = saved ? await api.patch(detailPath(saved.id), body) : await api.post(proposalList, body);
      const draft = response.data.data;
      setSaved(draft);
      savedFields = true;
      if (pdfMode && files.length) {
        const upload = new FormData();
        upload.append('file', files[0]);
        await api.post(pdfPath(draft.id), upload);
      } else if (!pdfMode && draft.hasPdf) {
        await api.delete(pdfPath(draft.id));
      }
      toast(saved ? 'Proposal saved.' : 'Draft created.');
      navigate(detailPath(draft.id), { replace: true });
    } catch (failure) {
      const message = apiMessage(failure, savedFields ? 'The PDF could not be updated.' : 'Could not save the proposal.');
      setError(savedFields ? `Your changes were saved. ${message} Choose a valid PDF if needed, then save again to retry.` : message);
    } finally { setBusy(false); }
  }

  async function removePdf() {
    setBusy(true);
    setError('');
    try {
      await api.delete(pdfPath(saved.id));
      setSaved({ ...saved, hasPdf: false, pdfName: null, pdfSize: null });
      toast('Proposal PDF removed.');
    } catch (failure) {
      setError(apiMessage(failure, 'Could not remove the proposal PDF.'));
    } finally { setBusy(false); }
  }

  return (
    <Card>
      <form className={styles.form} onSubmit={save} noValidate>
        {error && <ErrorNotice>{error}</ErrorNotice>}
        <Input {...field('title')} label="Title" maxLength={180} />
        <Input {...field('department')} label="Department" maxLength={120} />
        {needsSupervisor && <SupervisorSelect {...field('supervisorId')} />}
        <div className={styles.actions} role="group" aria-label="Proposal format">
          <Button variant={pdfMode ? 'secondary' : 'primary'} aria-pressed={!pdfMode} disabled={busy}
            onClick={() => setPdfMode(false)}>Enter details</Button>
          <Button variant={pdfMode ? 'primary' : 'secondary'} aria-pressed={pdfMode} disabled={busy}
            onClick={() => setPdfMode(true)}>Upload PDF</Button>
        </div>
        <p className={styles.muted}>You can save an incomplete draft. To submit, complete all three written fields or attach a PDF.</p>
        {pdfMode ? <ProposalPdfField proposal={saved} files={files} onChange={setFiles} onRemove={removePdf} busy={busy} />
          : writtenFields.map((key) => <Textarea key={key} {...field(key, false)} label={fieldLabels[key]} maxLength={6000} />)}
        <TagsInput label="Keywords" values={form.keywords} onChange={(value) => set('keywords', value)} disabled={busy} />
        <TopicSuggestions title={form.title} abstract={pdfMode ? undefined : form.abstract} keywords={form.keywords} selected={form.topic}
          onSelect={(value) => set('topic', value)} disabled={busy} allowWithoutAbstract />
        <div className={styles.fields}>
          <Input {...field('requestedBudget')} label="Requested budget" type="number" min={0.01} max={9999999999.99} step={0.01} />
          <Input {...field('durationMonths')} label="Duration in months" type="number" min={1} max={60} step={1} />
        </div>
        <div className={styles.actions}>
          <Button type="submit" loading={busy}>{saved ? 'Save changes' : 'Save draft'}</Button>
          {busy ? <Button variant="secondary" disabled>Cancel</Button>
            : <Button variant="secondary" as={Link} to={saved ? detailPath(saved.id) : proposalList}>Cancel</Button>}
        </div>
      </form>
    </Card>
  );
}
