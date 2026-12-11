import { AuthLayout } from '../components/auth/AuthLayout';
import { Skeleton } from '../components/ui';

export function SessionLoading() {
  return (
    <AuthLayout>
      <div role="status">
        <span className="sr-only">Loading workspace</span>
        <Skeleton width="72%" height="2rem" />
        <br /><Skeleton width="100%" height="2.75rem" />
        <br /><Skeleton width="100%" height="2.75rem" />
      </div>
    </AuthLayout>
  );
}
