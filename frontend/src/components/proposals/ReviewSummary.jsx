import { formatDate } from '../../utils/format';
import { Badge, Card, EmptyState } from '../ui';
import { recommendations, criteria } from './reviewOptions';
import styles from './proposals.module.css';
import sharedStyles from '../ui/RequestState.module.css';

export function ReviewSummary({ reviews }) {
  const completed = reviews.filter((review) => review.submittedAt).length;
  return (
    <Card className={sharedStyles.stack}>
      <h2>Reviews</h2>
      {!reviews.length ? <EmptyState title="No reviews yet" description="Assigned reviews will appear here." /> : (
        <div className={styles.reviewList}>
          <p className={sharedStyles.muted}>{completed} of {reviews.length} submitted</p>
          {reviews.map((review) => (
            <article className={styles.review} key={review.id}>
              <div className={sharedStyles.actions}>
                <h3>{review.reviewer ? `${review.reviewer.firstName} ${review.reviewer.lastName}` : 'Reviewer'}</h3>
                <Badge tone={review.submittedAt ? 'success' : 'warning'}>{review.submittedAt ? 'Submitted' : 'Pending'}</Badge>
              </div>
              <p className={sharedStyles.muted}>Due {formatDate(review.dueDate)}</p>
              {review.submittedAt && <>
                <p>Recommendation <strong>{recommendations[review.recommendation]}</strong></p>
                <dl className={sharedStyles.facts}>{Object.entries(criteria).map(([key, label]) => (
                  <div key={key}><dt>{label}</dt><dd>{review[key]} / 5</dd></div>
                ))}</dl>
                <p className={sharedStyles.prose}>{review.comments}</p>
              </>}
            </article>
          ))}
        </div>
      )}
    </Card>
  );
}
