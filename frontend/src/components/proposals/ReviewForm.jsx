import { useState } from 'react';
import { api, apiMessage } from '../../api/client';
import { formatDate } from '../../utils/format';
import { Button, Card, ErrorNotice, Select, Textarea, useToast } from '../ui';
import { criteria, recommendations } from './reviewOptions';
import styles from '../ui/RequestState.module.css';

export function ReviewForm({ review, onSaved }) {
  const [form, setForm] = useState({ originality: '', feasibility: '', impact: '', budget: '', comments: '', recommendation: '' });
  const [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const toast = useToast();
  const field = (key) => ({
    value: form[key], disabled: busy,
    onChange: (event) => setForm((current) => ({ ...current, [key]: event.target.value })),
  });

  async function submit(event) {
    event.preventDefault();
    setAttempted(true);
    if (Object.values(form).some((value) => !value.trim()) || busy) return;
    setBusy(true);
    setError('');
    const scores = Object.fromEntries(Object.keys(criteria).map((key) => [key, Number(form[key])]));
    try {
      await api.post(`/proposals/${review.proposalId}/reviews/${review.id}/submit`,
        { ...scores, comments: form.comments.trim(), recommendation: form.recommendation });
      toast('Review submitted.');
      onSaved();
    } catch (failure) {
      setError(apiMessage(failure, 'Could not submit your review.'));
      setBusy(false);
    }
  }

  return (
    <Card id="review-form">
      <form className={styles.form} onSubmit={submit} noValidate>
        <h2>Submit your review</h2>
        <p className={styles.muted}>Due {formatDate(review.dueDate)}. Score each criterion from 1 to 5.</p>
        {error && <ErrorNotice>{error}</ErrorNotice>}
        <div className={styles.fields}>
          {Object.entries(criteria).map(([key, label]) => (
            <Select key={key} label={label} {...field(key)} error={attempted && !form[key] ? 'Choose a score.' : undefined}>
              <option value="">Choose a score</option>
              {[1, 2, 3, 4, 5].map((score) => <option key={score} value={score}>{score}</option>)}
            </Select>
          ))}
        </div>
        <Textarea label="Review comments" {...field('comments')} maxLength={4000}
          error={attempted && !form.comments.trim() ? 'Enter your review comments.' : undefined} />
        <Select label="Recommendation" {...field('recommendation')} error={attempted && !form.recommendation ? 'Choose a recommendation.' : undefined}>
          <option value="">Choose a recommendation</option>
          {Object.entries(recommendations).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </Select>
        <div><Button type="submit" loading={busy}>Submit review</Button></div>
      </form>
    </Card>
  );
}
