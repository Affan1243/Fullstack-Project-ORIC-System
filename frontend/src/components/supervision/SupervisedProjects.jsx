import { useState } from 'react';
import { FolderKanban } from 'lucide-react';
import { queryPath, useRequest } from '../../hooks/useRequest';
import { RequestState } from '../research/RequestState';
import { Card, EmptyState, Pagination } from '../ui';
import { SupervisedProjectCard } from './SupervisedProjectCard';
import styles from './supervision.module.css';
import sharedStyles from '../ui/RequestState.module.css';

export function SupervisedProjects() {
  const [page, setPage] = useState(1);
  const request = useRequest(queryPath('/supervision/projects', { page, limit: 9 }));
  const projects = request.result?.data ?? [];
  return (
    <RequestState request={request}>
      {projects.length ? <div className={sharedStyles.stack}>
        <div className={styles.cards}>{projects.map((project) => <SupervisedProjectCard key={project.id} project={project} />)}</div>
        {request.result.meta.totalPages > 1 && <Pagination page={page} totalPages={request.result.meta.totalPages} onChange={setPage} />}
      </div> : <Card><EmptyState icon={FolderKanban} title="No supervised projects"
        description="Projects appear here when a proposal you supervise is approved." /></Card>}
    </RequestState>
  );
}
