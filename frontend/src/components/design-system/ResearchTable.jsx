import { useMemo, useState } from 'react';
import { Eye, MoreHorizontal } from 'lucide-react';
import { Avatar, Badge, Button, Card, Dropdown, Input, Select, Table, useToast } from '../ui';
import { statuses } from './examples';
import styles from './design-system.module.css';

const proposals = [
  { id: 1, title: 'Mapping heat exposure across urban neighborhoods', investigator: 'Amina Khan', status: 'Under review' },
  { id: 2, title: 'Low-cost sensors for watershed monitoring', investigator: 'Theo Bennett', status: 'Approved' },
  { id: 3, title: 'Language access in remote patient care', investigator: 'Leila Haddad', status: 'Draft' },
  { id: 4, title: 'Open archives for regional oral histories', investigator: 'Omar Rahman', status: 'Submitted' },
  { id: 5, title: 'Evaluating coastal flood warning coverage', investigator: 'Elena Morales', status: 'Rejected' },
];

export function ResearchTable() {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const columns = useMemo(() => [
    { key: 'title', label: 'Proposal', sortValue: (row) => row.title, render: (row) => <strong>{row.title}</strong> },
    { key: 'investigator', label: 'Investigator', sortValue: (row) => row.investigator,
      render: (row) => <span className={styles.person}><Avatar name={row.investigator} size="sm" />{row.investigator}</span> },
    { key: 'status', label: 'Status', sortValue: (row) => row.status, render: (row) => <Badge tone={statuses[row.status]}>{row.status}</Badge> },
    { key: 'actions', label: 'Actions', render: (row) => <Dropdown label={`Actions for ${row.title}`} trigger={<MoreHorizontal size={19} />}
      items={[{ label: 'Show status', icon: Eye, onSelect: () => toast(`Proposal status · ${row.status}`, 'info') }]} /> },
  ], [toast]);
  const rows = proposals.filter((row) => (!status || row.status === status) &&
    `${row.title} ${row.investigator}`.toLowerCase().includes(search.trim().toLowerCase()));
  const clear = () => { setSearch(''); setStatus(''); };
  return (
    <Card className={styles.stack}>
      <h3>Proposal list</h3>
      <div className={styles.filters}>
        <Input label="Search proposals" type="search" placeholder="Title or investigator"
          value={search} onChange={(event) => setSearch(event.target.value)} />
        <Select label="Status" value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="">All statuses</option>
          {Object.keys(statuses).map((option) => <option key={option}>{option}</option>)}
        </Select>
      </div>
      <Table key={`${search}-${status}`} columns={columns} rows={rows} label="Research proposals" pageSize={3}
        emptyAction={<Button variant="secondary" onClick={clear}>Clear filters</Button>} />
    </Card>
  );
}
