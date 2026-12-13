import { Link } from 'react-router-dom';
import { money } from '../projects/projectFormat';
import { projectStatuses } from '../projects/projectOptions';
import { Progress } from '../projects/Progress';
import { StatusBadge } from '../projects/StatusBadge';
import { Badge, Card } from '../ui';
import styles from './supervision.module.css';
import sharedStyles from '../ui/RequestState.module.css';

export function SupervisedProjectCard({ project }) {
  return (
    <Card className={sharedStyles.stack}>
      <div className={styles.heading}>
        <h2><Link className={styles.title} to={`/projects/${project.id}`}>{project.title}</Link></h2>
        <StatusBadge options={projectStatuses} value={project.status} />
      </div>
      <Progress label="Task progress" percent={project.progressPercent} />
      <div><Badge tone={project.overdueTasks ? 'warning' : 'neutral'}>
        {project.overdueTasks} overdue {project.overdueTasks === 1 ? 'task' : 'tasks'}
      </Badge></div>
      <div className={styles.funding}>
        <strong>Spent vs granted</strong>
        {project.funding.length ? project.funding.map(({ currency, spent, granted }) => <p key={currency}>
          {money(spent, currency)} spent of {money(granted, currency)} granted
        </p>) : <p>No grants recorded.</p>}
      </div>
    </Card>
  );
}
