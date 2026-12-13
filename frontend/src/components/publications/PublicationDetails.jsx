import { Link } from 'react-router-dom';
import { authorName, publicationTypes } from './publicationOptions';
import { RequestState } from '../research/RequestState';
import { Button, Modal } from '../ui';
import { useRequest } from '../../hooks/useRequest';
import styles from '../ui/RequestState.module.css';

export const allAuthors = ({ authors, coAuthors }) => [...authors.map(authorName), ...coAuthors].join(', ');

export function PublicationDetails({ id, onClose }) {
  const request = useRequest(`/publications/${encodeURIComponent(id)}`);
  const publication = request.result?.data;
  return (
    <Modal open title="Publication details" onClose={onClose} footer={<Button variant="secondary" onClick={onClose}>Close</Button>}>
      <RequestState request={request} missing="Publication unavailable">
        {publication && <div className={styles.stack}>
          <h3 className={styles.documentMeta}>{publication.title}</h3>
          <p>{publication.venue} · {publication.year} · {publicationTypes[publication.type]}</p>
          <p className={styles.prose}>{publication.abstract}</p>
          <dl className={styles.facts}>
            <div><dt>Topic</dt><dd>{publication.topic || '—'}</dd></div>
            <div><dt>Citations</dt><dd>{publication.citationCount}</dd></div>
            {publication.doi && <div><dt>DOI</dt><dd>{publication.doi}</dd></div>}
          </dl>
          <div className={styles.actions}>
            {publication.authors.map((author) => <Link key={author.id} to={`/profile/${author.id}`}>{authorName(author)}</Link>)}
            {publication.coAuthors.map((name) => <span key={name}>{name}</span>)}
          </div>
        </div>}
      </RequestState>
    </Modal>
  );
}
