import { Link, useParams } from 'react-router-dom';
import { RequestState } from '../../components/research/RequestState';
import { Breadcrumbs, Button } from '../../components/ui';
import { useRequest } from '../../hooks/useRequest';
import { listPath } from '../../components/projects/projectPaths';
import { ProjectDetail } from '../../components/projects/ProjectDetail';
import styles from '../../components/ui/RequestState.module.css';

export function ProjectDetailPage() {
  const { id } = useParams();
  const request = useRequest(`${listPath}/${encodeURIComponent(id)}`);
  const project = request.result?.data ?? (request.loading ? request.previousResult?.data : undefined);
  return (
    <div className={styles.page}>
      <Breadcrumbs items={[{ label: 'Projects', to: listPath }, { label: 'Project details' }]} />
      {project ? <ProjectDetail key={project.id} project={project} reload={request.reload} /> : (
        <RequestState request={request} missing="Project unavailable"
          action={<Button as={Link} to={listPath} variant="secondary">Back to projects</Button>} />
      )}
    </div>
  );
}
