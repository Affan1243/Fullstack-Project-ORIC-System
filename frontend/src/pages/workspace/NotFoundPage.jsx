import { CircleHelp } from 'lucide-react';
import { Brand } from '../../components/auth/Brand';
import { Card, EmptyState } from '../../components/ui';
import { OverviewLink } from '../../components/layout/OverviewLink';
import styles from '../../components/layout/layout.module.css';

export function NotFoundPage() {
  return (
    <main className={styles.notFound}>
      <Brand />
      <Card>
        <h1 className="sr-only">Page not found</h1>
        <EmptyState icon={CircleHelp} title="Page not found"
          description="Check the address or return to your workspace." action={<OverviewLink />} />
      </Card>
    </main>
  );
}
