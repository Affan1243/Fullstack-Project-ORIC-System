import { useState } from 'react';
import { api, apiMessage } from '../../api/client';
import { useAuth } from '../../hooks/useAuth';
import { TopicSuggestions } from '../research/TopicSuggestions';
import { VenueRecommendations } from '../research/VenueRecommendations';
import { TagsInput } from '../research/TagsInput';
import { Button, ErrorNotice, Input, Modal, Select, Textarea, useToast } from '../ui';
import { authorName, publicationTypes, publicationStatuses } from './publicationOptions';
import { AuthorPicker } from './AuthorPicker';
import styles from '../ui/RequestState.module.css';

export function PublicationEditor({ publication, projects, onClose, onSaved }) {
  const { user } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState(() => ({
    title: publication?.title ?? '', abstract: publication?.abstract ?? '', venue: publication?.venue ?? '',
    year: String(publication?.year ?? new Date().getFullYear()), citationCount: String(publication?.citationCount ?? 0),
    type: publication?.type ?? 'JOURNAL', status: publication?.status ?? 'SUBMITTED',
    doi: publication?.doi ?? '', projectId: publication?.projectId ?? '', topic: publication?.topic ?? null,
    coAuthors: publication?.coAuthors ?? [],
  }));
  const [authors, setAuthors] = useState(() => (publication?.authors ?? [user]).map((author) => ({
    id: author.id, name: authorName(author),
  })));
  const [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  const set = (name, value) => setForm((current) => ({ ...current, [name]: value }));
  const errors = {};
  for (const name of ['title', 'abstract', 'venue']) if (!form[name].trim()) errors[name] = 'This field is required.';
  if (!/^[1-9]\d{3}$/.test(form.year)) errors.year = 'Enter a four-digit year.';
  if (!/^\d+$/.test(form.citationCount) || Number(form.citationCount) > 2147483647) errors.citationCount = 'Enter a non-negative whole number.';
  if (form.doi.trim() && !/^10\.\d{4,9}\/[^\s\p{Cc}]+$/iu.test(form.doi.trim())) errors.doi = 'Enter a DOI such as 10.1234/example.';
  const noAuthors = !authors.length && !form.coAuthors.length;
  const field = (name) => ({
    name, value: form[name], disabled: busy, error: attempted ? errors[name] : undefined,
    onChange: (event) => set(name, event.target.value),
  });
  const linkedProject = publication?.project;
  const projectOptions = linkedProject && !projects.some(({ id }) => id === linkedProject.id) ? [...projects, linkedProject] : projects;

  async function submit(event) {
    event.preventDefault();
    setAttempted(true);
    if (busy || noAuthors) return;
    const invalid = Object.keys(errors)[0];
    if (invalid) { event.currentTarget.elements[invalid]?.focus(); return; }
    setBusy(true);
    setFailure('');
    const payload = {
      ...form, year: Number(form.year), citationCount: Number(form.citationCount),
      doi: form.doi.trim() || null, projectId: form.projectId || null, authorIds: authors.map(({ id }) => id),
    };
    try {
      if (publication) await api.patch(`/publications/${publication.id}`, payload);
      else await api.post('/publications', payload);
      toast(publication ? 'Publication updated.' : 'Publication added.');
      onSaved();
    } catch (error) {
      setFailure(apiMessage(error, 'Could not save the publication.'));
      setBusy(false);
    }
  }

  return (
    <Modal open title={publication ? 'Edit publication' : 'Add publication'} onClose={onClose} closeDisabled={busy}>
      <form className={styles.form} onSubmit={submit} noValidate>
        {failure && <ErrorNotice>{failure}</ErrorNotice>}
        <Input {...field('title')} label="Title" maxLength={180} required />
        <Textarea {...field('abstract')} label="Abstract" maxLength={6000} required />
        <TopicSuggestions title={form.title} abstract={form.abstract} selected={form.topic} onSelect={(topic) => set('topic', topic)} disabled={busy} />
        <VenueRecommendations title={form.title} abstract={form.abstract} topic={form.topic} disabled={busy} />
        <Input {...field('venue')} label="Venue" maxLength={180} required />
        <div className={styles.fields}>
          <Select {...field('type')} label="Publication type">
            {Object.entries(publicationTypes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </Select>
          <Select {...field('status')} label="Publication status">
            {Object.entries(publicationStatuses).map(([value, [label]]) => <option key={value} value={value}>{label}</option>)}
          </Select>
          <Input {...field('year')} label="Year" type="number" min={1000} max={9999} step={1} required />
          <Input {...field('citationCount')} label="Citation count" type="number" min={0} max={2147483647} step={1} required />
          <Input {...field('doi')} label="DOI" maxLength={255} />
          <Select {...field('projectId')} label="Project">
            <option value="">No linked project</option>
            {projectOptions.map(({ id, title }) => <option key={id} value={id}>{title}</option>)}
          </Select>
        </div>
        <AuthorPicker authors={authors} onChange={setAuthors} disabled={busy} />
        <TagsInput label="External co-authors" values={form.coAuthors} maxItems={30} maxLength={80}
          onChange={(value) => set('coAuthors', value)} disabled={busy} />
        {attempted && noAuthors && <ErrorNotice>Add at least one author.</ErrorNotice>}
        <div className={styles.actions}>
          <Button type="submit" loading={busy}>Save publication</Button>
          <Button variant="secondary" onClick={onClose} disabled={busy}>Cancel</Button>
        </div>
      </form>
    </Modal>
  );
}
