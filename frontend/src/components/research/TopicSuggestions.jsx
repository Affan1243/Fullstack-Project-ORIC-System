import { Badge, Button, ErrorNotice, Skeleton } from '../ui';
import { useSuggestions, percent } from './useSuggestions';
import styles from '../ui/RequestState.module.css';

export function TopicSuggestions({ title, abstract, keywords = [], selected, onSelect, disabled, allowWithoutAbstract = false }) {
  const { loading, request, result, available } = useSuggestions('/ai/classify', {
    title, abstract: abstract?.trim() ? abstract : undefined, keywords,
  }, allowWithoutAbstract);
  return (
    <section className={styles.aiPanel} aria-label="Topic suggestions">
      <div className={styles.actions}>
        <Button size="sm" variant="secondary" onClick={request} loading={loading} disabled={disabled || !available}>Suggest topic</Button>
        {selected && <>
          <Badge tone="primary">{selected}</Badge>
          <Button size="sm" variant="ghost" disabled={disabled} onClick={() => onSelect(null)}>Clear topic</Button>
        </>}
      </div>
      {!available && <p className={styles.muted}>{allowWithoutAbstract ? 'Enter a title for suggestions.' : 'Enter a title and abstract for suggestions.'}</p>}
      {loading && <Skeleton width="65%" />}
      {result?.error && <ErrorNotice>{result.error}</ErrorNotice>}
      {result?.records?.length === 0 && <p className={styles.muted}>No matching topics. You can save without a topic.</p>}
      {!!result?.records?.length && <ul className={styles.suggestions}>
        {result.records.map(({ topic, confidence, matchedKeywords }) => <li key={topic}>
          <Button size="sm" variant={selected === topic ? 'primary' : 'secondary'}
            aria-pressed={selected === topic} onClick={() => onSelect(topic)} disabled={disabled}>
            {topic} · {percent(confidence)}
          </Button>
          <p className={styles.muted}>{matchedKeywords.length ? `Matched ${matchedKeywords.join(', ')}` : 'No exact keyword matches.'}</p>
        </li>)}
      </ul>}
    </section>
  );
}
