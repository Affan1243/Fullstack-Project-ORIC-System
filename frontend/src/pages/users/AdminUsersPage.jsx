import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, apiMessage } from '../../api/client';
import { PageHeading } from '../../components/research/PageHeading';
import { RequestState } from '../../components/research/RequestState';
import { Avatar, Button, Card, Input, Select, Table, useToast } from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { queryPath, useRequest } from '../../hooks/useRequest';
import { roleLabels } from '../../routes/navigation';
import styles from '../../components/users/users.module.css';
import sharedStyles from '../../components/ui/RequestState.module.css';

const defaultFilters = { search: '', role: '', status: '', sort: 'name:ASC', page: 1 };

export function AdminUsersPage() {
  const toast = useToast();
  const { user } = useAuth();
  const [filters, setFilters] = useState(defaultFilters);
  const [busy, setBusy] = useState('');
  const { sort, ...params } = filters;
  const [sortBy, sortOrder] = sort.split(':');
  const request = useRequest(queryPath('/users', { ...params, sortBy, sortOrder, limit: 10 }));
  const filter = (key) => (event) => setFilters((current) => ({ ...current, [key]: event.target.value, page: 1 }));
  const roles = Object.entries(roleLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>);

  async function update(account, changes) {
    if (busy) return;
    setBusy(account.id);
    try {
      await api.patch(`/users/${account.id}`, changes);
      toast(changes.role ? 'Role updated.' : changes.isActive ? 'Account activated.' : 'Account deactivated.');
      if (filters.status && 'isActive' in changes) setFilters((current) => ({ ...current, page: 1 }));
      request.reload();
    } catch (error) { toast(apiMessage(error, 'Could not update this account.'), 'error'); }
    finally { setBusy(''); }
  }

  const columns = [
    { key: 'name', label: 'Name', render: (account) => (
      <div className={sharedStyles.person}>
        <Avatar size="sm" name={`${account.firstName} ${account.lastName}`} />
        <div>
          <Link className={sharedStyles.cellLink} to={`/profile/${account.id}`}>{account.firstName} {account.lastName}</Link>
          <p className={sharedStyles.muted}>{account.email}</p>
        </div>
      </div>
    ) },
    { key: 'department', label: 'Department', render: (account) => account.department || '—' },
    { key: 'role', label: 'Role', render: (account) => (
      <div className={sharedStyles.cellControls}><Select aria-label={`Role for ${account.firstName} ${account.lastName}`}
        value={account.role} disabled={!!busy || account.id === user.id}
        onChange={(event) => update(account, { role: event.target.value })}>{roles}</Select></div>
    ) },
    { key: 'isActive', label: 'Account status', render: (account) => (
      <Button size="sm" variant="secondary" role="switch" aria-checked={account.isActive} className={styles.statusSwitch}
        aria-label={`Active account for ${account.firstName} ${account.lastName}`}
        disabled={!!busy || account.id === user.id} onClick={() => update(account, { isActive: !account.isActive })}>
        {account.isActive ? 'Active' : 'Inactive'}
      </Button>
    ) },
  ];

  return (
    <div className={sharedStyles.page}>
      <PageHeading title="Users" description="Manage workspace roles and account access." />
      <Card className={sharedStyles.stack}>
        <div className={sharedStyles.filters}>
          <Input label="Search users" type="search" placeholder="Name or email" maxLength={254} value={filters.search} onChange={filter('search')} />
          <Select label="Filter by role" value={filters.role} onChange={filter('role')}><option value="">All roles</option>{roles}</Select>
          <Select label="Filter by status" value={filters.status} onChange={filter('status')}>
            <option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option>
          </Select>
          <Select label="Sort users" value={sort} onChange={filter('sort')}>
            <option value="name:ASC">Name (A–Z)</option><option value="name:DESC">Name (Z–A)</option>
            <option value="email:ASC">Email</option><option value="role:ASC">Role</option><option value="createdAt:DESC">Newest first</option>
          </Select>
        </div>
        {request.error
          ? <RequestState request={request} />
          : <Table columns={columns} rows={request.result?.data ?? []} label="User accounts" loading={request.loading}
            pagination={request.result?.meta} onPageChange={(page) => setFilters((current) => ({ ...current, page }))}
            emptyAction={<Button variant="secondary" onClick={() => setFilters(defaultFilters)}>Clear filters</Button>} />}
      </Card>
    </div>
  );
}
