import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { Pagination } from './Pagination';
import { EmptyState } from './EmptyState';
import { ErrorNotice } from './ErrorNotice';
import { Skeleton } from './Skeleton';
import styles from './Table.module.css';

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

export function Table({
  columns, rows, label, pageSize = 8, loading = false, error, pagination, onPageChange, emptyAction,
  emptyTitle = 'No matching records', emptyDescription = 'Adjust your search or filters to see more records.',
}) {
  const [sort, setSort] = useState(null);
  const [page, setPage] = useState(1);
  const ordered = useMemo(() => {
    if (!sort) return rows;
    const sortValue = columns.find((column) => column.key === sort.key).sortValue;
    return [...rows].sort((a, b) => {
      const first = sortValue(a);
      const second = sortValue(b);
      const comparison = typeof first === 'number' && typeof second === 'number'
        ? first - second : collator.compare(String(first), String(second));
      return comparison * sort.direction;
    });
  }, [rows, columns, sort]);
  const total = pagination?.total ?? ordered.length;
  const totalPages = pagination?.totalPages ?? Math.ceil(total / pageSize);
  const current = pagination?.page ?? Math.max(1, Math.min(totalPages, page));
  const visibleRows = pagination ? ordered : ordered.slice((current - 1) * pageSize, current * pageSize);
  const changeSort = (key) => {
    setSort((previous) => ({ key, direction: previous?.key === key ? -previous.direction : 1 }));
    setPage(1);
  };

  if (error) return <ErrorNotice>{error}</ErrorNotice>;
  return (
    <div className={styles.tableFrame}>
      <div className={styles.scroll} tabIndex={0} role="region" aria-label={`${label} table`}>
        <table aria-busy={loading || undefined}>
          <caption className="sr-only">{label}</caption>
          <thead><tr>{columns.map(({ key, label: heading, sortValue }) => {
            const active = sort?.key === key;
            const Icon = active ? (sort.direction === 1 ? ArrowUp : ArrowDown) : ArrowUpDown;
            return (
              <th key={key} scope="col" aria-sort={active ? (sort.direction === 1 ? 'ascending' : 'descending') : undefined}>
                {sortValue ? <button type="button" onClick={() => changeSort(key)}>{heading}<Icon size={13} aria-hidden="true" /></button> : heading}
              </th>
            );
          })}</tr></thead>
          <tbody>
            {loading && Array.from({ length: Math.min(3, pageSize) }, (_, index) => (
              <tr key={index} aria-hidden="true">{columns.map(({ key }) => <td key={key}><Skeleton width="70%" /></td>)}</tr>
            ))}
            {!loading && visibleRows.map((row) => (
              <tr key={row.id}>{columns.map(({ key, render }) => <td key={key}>{render ? render(row) : row[key]}</td>)}</tr>
            ))}
            {!loading && !ordered.length && (
              <tr><td colSpan={columns.length}><EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} /></td></tr>
            )}
          </tbody>
        </table>
      </div>
      {!loading && !!totalPages && (
        <div className={styles.footer}>
          <span>{total} {total === 1 ? 'record' : 'records'}</span>
          <Pagination page={current} totalPages={totalPages} onChange={onPageChange ?? setPage} />
        </div>
      )}
    </div>
  );
}
