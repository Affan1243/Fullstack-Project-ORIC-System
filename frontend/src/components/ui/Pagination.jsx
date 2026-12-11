import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './Button';
import styles from './Table.module.css';

export function Pagination({ page, totalPages, onChange }) {
  if (totalPages < 1) return null;
  return (
    <nav aria-label="Pagination" className={styles.pagination}>
      <span aria-live="polite">Page {page} of {totalPages}</span>
      <Button size="sm" variant="secondary" iconOnly aria-label="Previous page" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        <ChevronLeft size={16} />
      </Button>
      <Button size="sm" variant="secondary" iconOnly aria-label="Next page" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        <ChevronRight size={16} />
      </Button>
    </nav>
  );
}
