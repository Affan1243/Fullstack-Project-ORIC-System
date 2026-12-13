import { useState } from 'react';
import { X } from 'lucide-react';
import { queryPath, useRequest } from '../../hooks/useRequest';
import { RequestState } from '../research/RequestState';
import { Button, Input, Pagination } from '../ui';
import styles from '../ui/RequestState.module.css';

export function AuthorPicker({ authors, onChange, disabled }) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const request = useRequest(search.trim() ? queryPath('/users/lookup', { search: search.trim(), page, limit: 8 }) : null);
  const candidates = request.result?.data.filter(({ id }) => !authors.some((author) => author.id === id)) ?? [];

  return (
    <section className={styles.stack} aria-label="Registered authors">
      <h3>Registered authors</h3>
      {authors.length > 0 && <ul className={styles.tags}>{authors.map(({ id, name }) => (
        <li className={styles.tag} key={id}>{name}
          <button type="button" aria-label={`Remove author ${name}`} disabled={disabled}
            onClick={() => onChange(authors.filter((author) => author.id !== id))}><X size={14} aria-hidden="true" /></button>
        </li>
      ))}</ul>}
      <Input label="Find registered authors" type="search" maxLength={120} value={search} disabled={disabled || authors.length >= 30}
        placeholder="Search by name or department" onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
      {search.trim() && <RequestState request={request}>
        {candidates.length ? <div className={styles.actions}>{candidates.map(({ id, name }) => (
          <Button key={id} variant="secondary" size="sm" disabled={disabled || authors.length >= 30}
            onClick={() => { onChange([...authors, { id, name }]); setSearch(''); setPage(1); }}>Add {name}</Button>
        ))}</div> : <p className={styles.muted}>No available authors on this page.</p>}
        <Pagination page={page} totalPages={request.result?.meta.totalPages ?? 0} onChange={setPage} />
      </RequestState>}
    </section>
  );
}
