import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { topicNames } from '../../../../backend/src/ai/ai.constants';
import { api, apiMessage } from '../../api/client';
import { PublicationEditor } from '../../components/publications/PublicationEditor';
import { publicationStatuses, publicationTypes } from '../../components/publications/publicationOptions';
import { PageHeading } from '../../components/research/PageHeading';
import { RequestState } from '../../components/research/RequestState';
import { Badge, Button, Card, ConfirmDialog, Input, Select, Table, useToast } from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { queryPath, useRequest } from '../../hooks/useRequest';
import { allAuthors, PublicationDetails } from '../../components/publications/PublicationDetails';
import styles from '../../components/ui/RequestState.module.css';

const defaults = { search: '', year: '', type: '', projectId: '', topic: '', sort: 'year:DESC', page: 1 };

export function PublicationsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [url, setUrl] = useSearchParams();
  const openId = url.get('id');
  const [filters, setFilters] = useState(defaults);
  const [projectChoice, setProjectChoice] = useState(null);
  const [editor, setEditor] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const projectsRequest = useRequest('/projects?limit=100&sortBy=title&sortOrder=ASC');
  const projects = projectsRequest.result?.data ?? [];
  const { sort, year, ...params } = filters;
  const [sortBy, sortOrder] = sort.split(':');
  const request = useRequest(queryPath('/publications', {
    ...params, year: /^[1-9]\d{3}$/.test(year) ? year : undefined, sortBy, sortOrder, limit: 10,
  }));
  const rows = request.result?.data ?? [];
  const projectOptions = [...new Map([...projects, ...rows.map(({ project }) => project), projectChoice]
    .filter(Boolean).map((project) => [project.id, project])).values()].sort((a, b) => a.title.localeCompare(b.title));
  const change = (name) => (event) => {
    const value = event.target.value;
    if (name === 'projectId') setProjectChoice(projectOptions.find(({ id }) => id === value) ?? null);
    setFilters((previous) => ({ ...previous, [name]: value, page: 1 }));
  };
  const canCreate = ['ADMIN', 'RESEARCHER', 'SUPERVISOR'].includes(user.role);
  const filterActive = filters.search || filters.year || filters.type || filters.projectId || filters.topic;

  async function remove() {
    setBusy(true);
    try {
      await api.delete(`/publications/${deleting.id}`);
      toast('Publication deleted.');
      setDeleting(null);
      setFilters((previous) => ({ ...previous, page: 1 }));
      request.reload();
    } catch (error) { toast(apiMessage(error, 'Could not delete the publication.'), 'error'); }
    finally { setBusy(false); }
  }

  const columns = [
    { key: 'title', label: 'Publication', render: (publication) => <div>
      <Link className={styles.cellLink} to={`?id=${publication.id}`}>{publication.title}</Link>
      <p className={styles.muted}>{allAuthors(publication)}</p>
    </div> },
    { key: 'venue', label: 'Venue', render: ({ venue, type }) => <div>{venue}<p className={styles.muted}>{publicationTypes[type]}</p></div> },
    { key: 'year', label: 'Year' },
    { key: 'topic', label: 'Topic', render: ({ topic }) => topic ? <Badge>{topic}</Badge> : '—' },
    { key: 'status', label: 'Status', render: ({ status }) => {
      const [label, tone] = publicationStatuses[status];
      return <Badge tone={tone}>{label}</Badge>;
    } },
    { key: 'citationCount', label: 'Citations' },
    { key: 'actions', label: 'Actions', render: (publication) => (user.role === 'ADMIN' || publication.createdById === user.id) && (
      <div className={styles.actions}>
        <Button size="sm" variant="secondary" aria-label={`Edit ${publication.title}`} onClick={() => setEditor({ publication })}>Edit</Button>
        <Button size="sm" variant="ghost" aria-label={`Delete ${publication.title}`} onClick={() => setDeleting(publication)}>Delete</Button>
      </div>
    ) },
  ];

  return (
    <div className={styles.page}>
      <PageHeading title="Publications" description="Browse published and in-progress research outputs."
        action={canCreate && <Button onClick={() => setEditor({})}>Add publication</Button>} />
      <Card className={styles.stack}>
        <div className={styles.filters}>
          <Input label="Search publications" type="search" maxLength={180} placeholder="Title, venue, or author" value={filters.search} onChange={change('search')} />
          <Input label="Filter by year" type="number" min={1000} max={9999} value={year} onChange={change('year')} />
          <Select label="Filter by type" value={filters.type} onChange={change('type')}>
            <option value="">All types</option>{Object.entries(publicationTypes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </Select>
          <Select label="Filter by project" value={filters.projectId} onChange={change('projectId')}>
            <option value="">All projects</option>{projectOptions.map(({ id, title }) => <option key={id} value={id}>{title}</option>)}
          </Select>
          <Select label="Filter by topic" value={filters.topic} onChange={change('topic')}>
            <option value="">All topics</option>{topicNames.map((topic) => <option key={topic}>{topic}</option>)}
          </Select>
          <Select label="Sort publications" value={sort} onChange={change('sort')}>
            <option value="year:DESC">Newest year</option><option value="year:ASC">Oldest year</option>
            <option value="title:ASC">Title (A–Z)</option><option value="venue:ASC">Venue (A–Z)</option>
            <option value="citationCount:DESC">Most cited</option>
          </Select>
        </div>
        {request.error ? <RequestState request={request} /> : <Table label="Publications" columns={columns} rows={rows}
          loading={request.loading} pagination={request.result?.meta}
          onPageChange={(page) => setFilters((previous) => ({ ...previous, page }))}
          emptyTitle={filterActive ? 'No matching publications' : 'No publications yet'}
          emptyDescription={filterActive ? 'Adjust the search or filters.' : 'Publications will appear here when they are added.'}
          emptyAction={filterActive ? <Button variant="secondary" onClick={() => { setFilters(defaults); setProjectChoice(null); }}>Clear filters</Button> : undefined} />}
      </Card>
      {openId && <PublicationDetails key={openId} id={openId} onClose={() => setUrl({}, { replace: true })} />}
      {editor && <PublicationEditor publication={editor.publication} projects={projects} onClose={() => setEditor(null)}
        onSaved={() => { setEditor(null); setFilters((previous) => ({ ...previous, page: 1 })); request.reload(); }} />}
      {deleting && <ConfirmDialog open title="Delete publication" description={`Delete “${deleting.title}” from the publication list?`}
        confirmLabel="Delete publication" onClose={() => setDeleting(null)} onConfirm={remove} loading={busy} />}
    </div>
  );
}
