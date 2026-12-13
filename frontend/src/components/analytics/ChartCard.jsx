import { ResponsiveContainer } from 'recharts';
import { BarChart3 } from 'lucide-react';
import { Card, EmptyState } from '../ui';
import { count } from './chartOptions';
import styles from './analytics.module.css';

export const legendLabel = (name) => <span className={styles.legendLabel}>{name}</span>;

export function ChartCard({ title, units, rows, children, control, summary, empty = 'Activity will appear here as records are added.' }) {
  return (
    <Card as="section" className={styles.chartCard} aria-label={title}>
      <header className={styles.chartHeading}>
        <div><h2>{title}</h2><p>{units}</p></div>
        {control}
      </header>
      {rows.length ? (
        <>
          <ResponsiveContainer width="100%" height={242} minWidth={0} initialDimension={{ width: 360, height: 242 }}>
            {children}
          </ResponsiveContainer>
          <details className={styles.chartDetails}>
            <summary>View values</summary>
            <ul>{rows.map((row) => <li key={row.projectId ?? row.label}>{row.label} · {summary?.(row) ?? count.format(row.count)}</li>)}</ul>
          </details>
        </>
      ) : <EmptyState icon={BarChart3} title="No data yet" description={empty} />}
    </Card>
  );
}
