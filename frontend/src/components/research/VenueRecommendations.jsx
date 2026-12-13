import { Badge, Button, ErrorNotice, Skeleton } from '../ui';
import { useSuggestions, percent } from './useSuggestions';
import styles from '../publications/publications.module.css';
import sharedStyles from '../ui/RequestState.module.css';

export function VenueRecommendations({ title, abstract, topic, disabled }) {
  const { request, loading, result, available } = useSuggestions('/ai/recommend-venues', { title, abstract, topic: topic || undefined });
  return (
    <section className={sharedStyles.aiPanel} aria-label="Recommended venues">
      <div className={sharedStyles.aiHeading}>
        <h3>Recommended venues</h3>
        <Button size="sm" variant="secondary" loading={loading} disabled={disabled || !available} onClick={request}>Find venues</Button>
      </div>
      {loading && <Skeleton width="75%" />}
      {result?.error && <ErrorNotice>{result.error}</ErrorNotice>}
      {result?.records?.length === 0 && <p className={sharedStyles.muted}>No venues match this text.</p>}
      {!!result?.records?.length && <ol className={styles.venueList}>
        {result.records.map(({ name, score, reason }) => <li key={name}>
          <div className={sharedStyles.aiHeading}><strong>{name}</strong><Badge tone="info">{percent(score)} fit</Badge></div>
          <p className={sharedStyles.muted}>{reason}</p>
        </li>)}
      </ol>}
    </section>
  );
}
