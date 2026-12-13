import { useEffect, useState } from 'react';
import { api, apiMessage } from '../../api/client';
import { Button, ErrorNotice, Select, Skeleton } from '../ui';
import styles from './proposals.module.css';

const path = '/users/lookup?role=SUPERVISOR&limit=100';

export function SupervisorSelect({ value, ...field }) {
  const [options, setOptions] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      try {
        const { data: first } = await api.get(path, { signal });
        const remaining = await Promise.all(Array.from({ length: Math.max(0, first.meta.totalPages - 1) },
          (_, index) => api.get(`${path}&page=${index + 2}`, { signal })));
        if (!signal.aborted) setOptions([...first.data, ...remaining.flatMap(({ data }) => data.data)]);
      } catch (failure) {
        if (!signal.aborted) setError(apiMessage(failure, 'Could not load supervisors.'));
      }
    }
    void load();
    return () => controller.abort();
  }, [attempt]);

  const unavailable = !!value && options && !options.some(({ id }) => id === value);
  return (
    <div className={styles.picker}>
      <Select {...field} label="Supervisor" value={value} disabled={field.disabled || !options}
        helper={unavailable ? 'The previous supervisor is unavailable. Choose an active supervisor.' : 'Your supervisor endorses the proposal before peer review.'}>
        <option value="">{options?.length === 0 ? 'No active supervisors' : 'Select a supervisor'}</option>
        {value && (!options || unavailable) && <option value={value} disabled>Current selection</option>}
        {options?.map(({ id, name, department }) => <option key={id} value={id}>{department ? `${name} · ${department}` : name}</option>)}
      </Select>
      {!options && !error && <div role="status"><span className="sr-only">Loading supervisors</span><Skeleton width="45%" /></div>}
      {error && <div className={styles.picker}>
        <ErrorNotice>{error}</ErrorNotice>
        <div><Button variant="secondary" size="sm" onClick={() => { setError(''); setAttempt((count) => count + 1); }}>Retry</Button></div>
      </div>}
    </div>
  );
}
