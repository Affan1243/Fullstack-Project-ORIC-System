import { Link } from 'react-router-dom';
import { Card, EmptyState } from '../ui';
import styles from '../publications/publications.module.css';
import sharedStyles from '../ui/RequestState.module.css';

export function ProfilePublications({ publications, stats }) {
  return (
    <Card className={sharedStyles.stack}>
      <h2>Research output</h2>
      <dl className={sharedStyles.facts}>
        <div><dt>Publications</dt><dd>{stats.publications.toLocaleString()}</dd></div>
        <div><dt>Total citations</dt><dd>{stats.totalCitations.toLocaleString()}</dd></div>
        <div><dt>Projects</dt><dd>{stats.projects.toLocaleString()}</dd></div>
      </dl>
      <h3>Publications</h3>
      {publications.length ? <ul className={styles.venueList}>{publications.map((publication) => (
        <li key={publication.id}>
          <Link className={sharedStyles.cellLink} to={`/publications?id=${publication.id}`}>{publication.title}</Link>
          <p className={sharedStyles.muted}>{publication.venue} · {publication.year} · {publication.citationCount} citations</p>
        </li>
      ))}</ul> : <EmptyState title="No publications yet" description="Publications will appear here when this user is listed as an author." />}
    </Card>
  );
}
