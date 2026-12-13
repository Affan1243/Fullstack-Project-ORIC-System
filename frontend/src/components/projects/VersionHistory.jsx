import { useState } from 'react';
import { api, apiMessage } from '../../api/client';
import { queryPath, useRequest } from '../../hooks/useRequest';
import { formatDate } from '../../utils/format';
import { RequestState } from '../research/RequestState';
import { Badge, Button, Drawer, EmptyState, Pagination, useToast } from '../ui';
import { UploadDialog } from './UploadDialog';
import styles from './projects.module.css';
import sharedStyles from '../ui/RequestState.module.css';

export function VersionHistory({ path, document, canContribute, onClose, onUpdated }) {
  const [page, setPage] = useState(1);
  const [adding, setAdding] = useState(false);
  const [downloading, setDownloading] = useState(null);
  const toast = useToast();
  const url = `${path}/${document.id}/versions`;
  const request = useRequest(queryPath(url, { page, limit: 8 }));
  const versions = request.result?.data ?? [];

  async function download(version) {
    setDownloading(version.id);
    try {
      const response = await api.get(`${url}/${version.versionNumber}/download`, { responseType: 'blob' });
      const href = URL.createObjectURL(response.data);
      const link = window.document.createElement('a');
      link.href = href;
      link.download = version.originalName;
      link.click();
      setTimeout(() => URL.revokeObjectURL(href), 1000);
      toast('Download started.');
    } catch (error) {
      toast(apiMessage(error, 'Could not download this version.'), 'error');
    } finally { setDownloading(null); }
  }

  return <>
    <Drawer open title="Version history" onClose={onClose}>
      <div className={sharedStyles.stack}>
        <h3 className={sharedStyles.documentMeta}>{document.title}</h3>
        {canContribute && <div><Button onClick={() => setAdding(true)}>Upload new version</Button></div>}
        <RequestState request={request} missing="Document unavailable">
          {versions.length ? <ul className={styles.rows}>{versions.map((version) => (
            <li key={version.id} className={sharedStyles.stack}>
              <div className={sharedStyles.actions}><Badge tone="primary">Version {version.versionNumber}</Badge><span>{formatDate(version.createdAt)}</span></div>
              <div className={sharedStyles.documentMeta}><strong>{version.originalName}</strong>
                <p className={sharedStyles.muted}>{Math.max(1, Math.ceil(version.fileSize / 1024)).toLocaleString()} KB</p>
                {version.changeNote && <p className={sharedStyles.prose}>{version.changeNote}</p>}
              </div>
              <div><Button variant="secondary" size="sm" onClick={() => download(version)}
                loading={downloading === version.id} disabled={downloading !== null && downloading !== version.id}>
                Download version {version.versionNumber}
              </Button></div>
            </li>
          ))}</ul> : <EmptyState title="No versions available" />}
          <Pagination page={page} totalPages={request.result?.meta.totalPages ?? 0} onChange={setPage} />
        </RequestState>
      </div>
    </Drawer>
    {adding && <UploadDialog path={url} newVersion onClose={() => setAdding(false)}
      onSaved={() => { setAdding(false); setPage(1); request.reload(); onUpdated(); }} />}
  </>;
}
