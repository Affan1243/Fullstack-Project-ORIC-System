import { useState } from 'react';
import { api, apiMessage } from '../../api/client';
import { queryPath, useRequest } from '../../hooks/useRequest';
import { formatDate } from '../../utils/format';
import { RequestState } from '../research/RequestState';
import { Button, Card, Select, Table, useToast } from '../ui';
import { fullName, today } from './projectFormat';
import { Options } from './Options';
import { priorities, taskStatuses } from './projectOptions';
import { ProjectFormDialog } from './ProjectFormDialog';
import { ProjectRemoveDialog } from './ProjectRemoveDialog';
import { StatusBadge } from './StatusBadge';
import styles from './projects.module.css';
import sharedStyles from '../ui/RequestState.module.css';

const taskFilters = { status: '', assignee: '', priority: '', overdue: '', sort: 'dueDate:ASC', page: 1 };

const emptyTask = { priority: 'MEDIUM', status: 'TODO' };

export function ProjectTasks({ project, canManage, canContribute, reload }) {
  const [filters, setFilters] = useState(taskFilters);
  const [editor, setEditor] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const { sort, ...params } = filters;
  const [sortBy, sortOrder] = sort.split(':');
  const path = `/projects/${project.id}/tasks`;
  const request = useRequest(queryPath(path, { ...params, sortBy, sortOrder, limit: 8 }));
  const change = (key) => (event) => setFilters((previous) => ({ ...previous, [key]: event.target.value, page: 1 }));
  const people = Object.fromEntries(project.members.map(({ userId, user }) => [userId, [fullName(user)]]));
  const milestones = Object.fromEntries(project.milestones.map(({ id, title }) => [id, [title]]));
  const date = today();
  const fields = [
    { name: 'title', label: 'Task title', maxLength: 180, wide: true },
    { name: 'description', label: 'Description', type: 'textarea', maxLength: 3000 },
    { name: 'dueDate', label: 'Due date', type: 'date' },
    { name: 'priority', label: 'Priority', options: priorities },
    { name: 'status', label: 'Task status', options: taskStatuses },
    { name: 'assigneeId', label: 'Assignee', optional: true, options: { '': ['Unassigned'], ...people } },
    { name: 'milestoneId', label: 'Milestone', optional: true, options: { '': ['No milestone'], ...milestones }, wide: true },
  ];

  function refresh(resetPage = false) {
    if (resetPage) setFilters((previous) => ({ ...previous, page: 1 }));
    request.reload();
    reload();
  }

  async function changeStatus(task, status) {
    setBusy(true);
    try {
      await api.patch(`${path}/${task.id}`, { status });
      toast('Task status updated.');
      refresh(!!(filters.status || filters.overdue));
    } catch (error) { toast(apiMessage(error, 'Could not update task status.'), 'error'); }
    finally { setBusy(false); }
  }

  const columns = [
    { key: 'title', label: 'Task', render: (task) => <div>
      <strong>{task.title}</strong>
      {task.milestoneId && <p className={sharedStyles.muted}>{milestones[task.milestoneId]?.[0]}</p>}
    </div> },
    { key: 'assignee', label: 'Assignee', render: (task) => people[task.assigneeId]?.[0] ?? 'Unassigned' },
    { key: 'priority', label: 'Priority', render: (task) => <StatusBadge options={priorities} value={task.priority} /> },
    { key: 'dueDate', label: 'Due date', render: (task) => {
      const overdue = task.status !== 'DONE' && task.dueDate < date;
      return <div className={`${styles.nowrap} ${overdue ? styles.overdue : ''}`}>
        {formatDate(task.dueDate)}{overdue && <p>Overdue</p>}
      </div>;
    } },
    { key: 'status', label: 'Status', render: (task) => canContribute ? (
      <div className={sharedStyles.cellControls}>
        <Select aria-label={`Status for ${task.title}`} value={task.status} disabled={busy}
          onChange={(event) => changeStatus(task, event.target.value)}><Options values={taskStatuses} /></Select>
      </div>
    ) : <StatusBadge options={taskStatuses} value={task.status} /> },
    ...(canManage ? [{ key: 'actions', label: 'Actions', render: (task) => <div className={sharedStyles.actions}>
      <Button size="sm" variant="secondary" aria-label={`Edit ${task.title}`} onClick={() => setEditor(task)}>Edit</Button>
      <Button size="sm" variant="ghost" aria-label={`Delete ${task.title}`} onClick={() => setDeleting(task)}>Delete</Button>
    </div> }] : []),
  ];
  const filtering = filters.status || filters.assignee || filters.priority || filters.overdue;

  return (
    <Card className={sharedStyles.stack}>
      <div className={styles.sectionHead}><h2>Tasks</h2>{canContribute && <Button onClick={() => setEditor(emptyTask)}>New task</Button>}</div>
      <div className={sharedStyles.filters}>
        <Select label="Filter by status" value={filters.status} onChange={change('status')}>
          <option value="">All statuses</option><Options values={taskStatuses} />
        </Select>
        <Select label="Filter by assignee" value={filters.assignee} onChange={change('assignee')}>
          <option value="">Anyone</option><option value="me">Assigned to me</option><Options values={people} />
        </Select>
        <Select label="Filter by priority" value={filters.priority} onChange={change('priority')}>
          <option value="">All priorities</option><Options values={priorities} />
        </Select>
        <Select label="Due dates" value={filters.overdue} onChange={change('overdue')}>
          <option value="">All due dates</option><option value="true">Overdue</option>
        </Select>
        <Select label="Sort tasks" value={sort} onChange={change('sort')}>
          <option value="dueDate:ASC">Due soonest</option><option value="dueDate:DESC">Due latest</option>
          <option value="priority:DESC">Highest priority</option><option value="createdAt:DESC">Newest first</option>
        </Select>
      </div>
      {request.error ? <RequestState request={request} /> : (
        <Table columns={columns} rows={request.result?.data ?? []} label="Project tasks" loading={request.loading}
          pagination={request.result?.meta} onPageChange={(page) => setFilters((previous) => ({ ...previous, page }))}
          emptyTitle={filtering ? 'No matching tasks' : 'No tasks yet'}
          emptyDescription={filtering ? 'Adjust your filters to see more tasks.' : 'Create a task to start tracking the work.'}
          emptyAction={filtering ? <Button variant="secondary" onClick={() => setFilters(taskFilters)}>Clear filters</Button> : undefined} />
      )}
      {editor && <ProjectFormDialog title={editor.id ? 'Edit task' : 'New task'} fields={fields} initial={editor}
        submitLabel="Save task" success={editor.id ? 'Task updated.' : 'Task created.'} onClose={() => setEditor(null)}
        onSave={(body) => editor.id ? api.patch(`${path}/${editor.id}`, body) : api.post(path, body)}
        onSaved={() => { setEditor(null); refresh(true); }} />}
      {deleting && <ProjectRemoveDialog title="Delete task" confirmLabel="Delete task" success="Task deleted."
        description={`Delete “${deleting.title}” from the project?`}
        onClose={() => setDeleting(null)} onRemove={() => api.delete(`${path}/${deleting.id}`)}
        onSaved={() => { setDeleting(null); refresh(true); }} />}
    </Card>
  );
}
