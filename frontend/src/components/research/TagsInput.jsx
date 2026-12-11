import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { Button, Input } from '../ui';
import styles from '../ui/RequestState.module.css';

export function TagsInput({ label, values, onChange, disabled, maxLength = 60, maxItems = 12 }) {
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  function add() {
    const tag = draft.trim();
    if (!tag) return;
    if ([...tag].length > maxLength) { setError(`Use ${maxLength} characters or fewer.`); return; }
    if (values.length >= maxItems) { setError(`Use up to ${maxItems} tags.`); return; }
    if (values.some((value) => value.toLowerCase() === tag.toLowerCase())) { setError('This tag is already added.'); return; }
    onChange([...values, tag]);
    setDraft('');
    setError('');
  }
  return (
    <div>
      <div className={styles.tagEntry}>
        <Input label={label} value={draft} placeholder="Type a tag and press Enter" error={error} disabled={disabled}
          onChange={(event) => { setDraft(event.target.value); setError(''); }}
          onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); add(); } }} />
        <Button variant="secondary" iconOnly aria-label={`Add ${label.toLowerCase()} tag`} onClick={add} disabled={disabled || !draft.trim()}>
          <Plus size={17} aria-hidden="true" />
        </Button>
      </div>
      {!!values.length && <ul className={styles.tags}>
        {values.map((tag) => <li className={styles.tag} key={tag}>{tag}
          <button type="button" aria-label={`Remove ${tag}`} disabled={disabled}
            onClick={() => { onChange(values.filter((value) => value !== tag)); setError(''); }}><X size={14} aria-hidden="true" /></button>
        </li>)}
      </ul>}
    </div>
  );
}
