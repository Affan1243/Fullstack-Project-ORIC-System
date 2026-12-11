import { LockKeyhole } from 'lucide-react';
import { Card, EmptyState } from '../../components/ui';
import { OverviewLink } from '../../components/layout/OverviewLink';
import styles from '../../components/layout/layout.module.css';

export function ForbiddenPage() {
  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Access denied</h1>
      <Card>
        <EmptyState icon={LockKeyhole} title="This page is restricted"
          description="Your workspace role does not have access to this page." action={<OverviewLink />} />
      </Card>
    </div>
  );
}
