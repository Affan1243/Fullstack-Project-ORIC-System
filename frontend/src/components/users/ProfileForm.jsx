import { useState } from 'react';
import { api, apiMessage } from '../../api/client';
import { TagsInput } from '../research/TagsInput';
import { Button, Card, ErrorNotice, Input, Textarea, useToast } from '../ui';
import styles from '../ui/RequestState.module.css';

export function ProfileForm({ profile }) {
  const toast = useToast();
  const [form, setForm] = useState({
    title: profile.title ?? '', department: profile.department ?? '', bio: profile.bio ?? '',
    orcid: profile.orcid ?? '', researchInterests: profile.researchInterests,
  });
  const [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  const orcidError = form.orcid.trim() && !/^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$/.test(form.orcid.trim())
    ? 'Use the format 0000-0000-0000-0000.' : '';
  const change = (name, value) => { setForm((current) => ({ ...current, [name]: value })); setFailure(''); };
  const field = (name) => ({ value: form[name], disabled: busy, onChange: (event) => change(name, event.target.value) });

  async function save(event) {
    event.preventDefault();
    setAttempted(true);
    if (orcidError || busy) return;
    setBusy(true);
    try {
      const { data: { data } } = await api.patch('/users/me', form);
      const { title, department, bio, orcid, researchInterests } = data;
      setForm({ title: title ?? '', department: department ?? '', bio: bio ?? '', orcid: orcid ?? '', researchInterests });
      toast('Profile updated.');
    } catch (error) {
      setFailure(apiMessage(error, 'Could not save your profile.'));
    } finally { setBusy(false); }
  }

  return (
    <Card>
      <form className={styles.form} onSubmit={save} noValidate>
        <h2>Profile details</h2>
        {failure && <ErrorNotice>{failure}</ErrorNotice>}
        <div className={styles.fields}>
          <Input {...field('title')} label="Academic title" maxLength={100} placeholder="Research associate" />
          <Input {...field('department')} label="Department" maxLength={120} placeholder="Environmental Science" />
        </div>
        <Textarea {...field('bio')} label="Biography" maxLength={2500} />
        <Input {...field('orcid')} label="ORCID" maxLength={19} error={attempted ? orcidError : undefined}
          placeholder="0000-0002-1825-0097" />
        <TagsInput label="Research interests" values={form.researchInterests} onChange={(value) => change('researchInterests', value)} disabled={busy} />
        <div><Button type="submit" loading={busy}>Save profile</Button></div>
      </form>
    </Card>
  );
}
