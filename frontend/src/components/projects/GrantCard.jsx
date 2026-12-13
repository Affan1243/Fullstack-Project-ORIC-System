import { formatDate } from '../../utils/format';
import { Button, Card } from '../ui';
import { grantStatuses } from './projectOptions';
import { money } from './projectFormat';
import { Progress } from './Progress';
import { StatusBadge } from './StatusBadge';
import styles from './projects.module.css';
import sharedStyles from '../ui/RequestState.module.css';

export function GrantCard({ grant, addExpense }) {
  const format = (amount) => money(amount, grant.currency);
  return (
    <Card className={sharedStyles.stack}>
      <div className={styles.sectionHead}><h3>{grant.funderName}</h3><StatusBadge options={grantStatuses} value={grant.status} /></div>
      <p className={sharedStyles.muted}>Award date {formatDate(grant.awardedDate)}</p>
      <Progress label="Grant spent" percent={Math.round(grant.spent * 100 / grant.amount)}
        detail={`${format(grant.spent)} of ${format(grant.amount)}`} />
      {addExpense && <div><Button size="sm" variant="secondary" onClick={() => addExpense(grant)}>Add expense</Button></div>}
    </Card>
  );
}
