import { Card, EmptyState } from '../ui';
import styles from '../ui/RequestState.module.css';

export function ProfileDetails({ profile }) {
  const { title, department, bio, orcid, researchInterests } = profile;
  return (
    <Card className={styles.stack}>
      <h2>Profile details</h2>
      {!title && !department && !bio && !orcid && !researchInterests.length
        ? <EmptyState title="No profile details yet" description="This user has not added academic information." />
        : <>
          <dl className={styles.facts}>
            <div><dt>Academic title</dt><dd>{title || '—'}</dd></div>
            <div><dt>Department</dt><dd>{department || '—'}</dd></div>
            <div><dt>ORCID</dt><dd>{orcid || '—'}</dd></div>
          </dl>
          {bio && <section className={styles.prose}><h3>Biography</h3><p>{bio}</p></section>}
          <h3>Research interests</h3>
          {researchInterests.length ? <ul className={styles.tags}>{researchInterests.map((tag) =>
            <li key={tag} className={styles.tag}>{tag}</li>)}</ul> : <p className={styles.muted}>No research interests added.</p>}
        </>}
    </Card>
  );
}
