import { useState } from 'react';
import { api } from '../../api/client';
import { queryPath, useRequest } from '../../hooks/useRequest';
import { RequestState } from '../research/RequestState';
import { Badge, Button, Card, Table } from '../ui';
import { ProjectRemoveDialog } from './ProjectRemoveDialog';
import { UploadDialog } from './UploadDialog';
import { VersionHistory } from './VersionHistory';
import styles from './projects.module.css';
import sharedStyles from '../ui/RequestState.module.css';

export function ProjectDocuments({ project, canManage, canContribute }) {
  const [page, setPage] = useState(1);
  const [uploading, setUploading] = useState(false);
  const [history, setHistory] = useState(null);
  const [removing, setRemoving] = useState(null);
  const path = `/projects/${project.id}/documents`;
  const request = useRequest(queryPath(path, { page, limit: 8 }));
  const columns = [
    { key: 'title', label: 'Document', render: (document) => <strong>{document.title}</strong> },
    { key: 'category', label: 'Category' },
    { key: 'currentVersion', label: 'Latest version', render: (document) => <Badge tone="primary">Version {document.currentVersion}</Badge> },
    { key: 'actions', label: 'Actions', render: (document) => <div className={sharedStyles.actions}>
      <Button variant="secondary" size="sm" onClick={() => setHistory(document)}>Version history</Button>
      {canManage && <Button variant="ghost" size="sm" aria-label={`Delete ${document.title}`} onClick={() => setRemoving(document)}>Delete</Button>}
    </div> },
  ];

  return (
    <Card className={sharedStyles.stack}>
      <div className={styles.sectionHead}><h2>Documents</h2>{canContribute && <Button onClick={() => setUploading(true)}>Upload document</Button>}</div>
      {request.error ? <RequestState request={request} /> : <Table columns={columns} rows={request.result?.data ?? []}
        label="Project documents" loading={request.loading} pagination={request.result?.meta} onPageChange={setPage}
        emptyTitle="No documents yet" emptyDescription={canContribute ? 'Upload a research file to start its version history.' : 'Project documents will appear here when the team uploads them.'} />}
      {uploading && <UploadDialog path={path} onClose={() => setUploading(false)}
        onSaved={() => { setUploading(false); setPage(1); request.reload(); }} />}
      {history && <VersionHistory key={history.id} path={path} document={history} canContribute={canContribute}
        onClose={() => setHistory(null)} onUpdated={request.reload} />}
      {removing && <ProjectRemoveDialog title="Delete document" confirmLabel="Delete document" success="Document deleted."
        description={`Remove “${removing.title}” and its versions from the project?`} onClose={() => setRemoving(null)}
        onRemove={() => api.delete(`${path}/${removing.id}`)} onSaved={() => { setRemoving(null); setPage(1); request.reload(); }} />}
    </Card>
  );
}
