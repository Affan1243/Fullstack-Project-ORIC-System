import { fullName } from './projectFormat';
import { Progress } from './Progress';
import { formatDate } from '../../utils/format';
import { Card } from '../ui';
import styles from '../ui/RequestState.module.css';

export function ProjectOverview({ project }) {
  const lead = project.members.find((member) => member.userId === project.leadId)?.user;
  return (
    <div className={styles.stack}>
      <Card className={styles.stack}>
        <h2>Project summary</h2>
        <p className={styles.prose}>{project.summary}</p>
        <dl className={styles.facts}>
          <div><dt>Project lead</dt><dd>{lead ? fullName(lead) : '—'}</dd></div>
          <div><dt>Start date</dt><dd>{formatDate(project.startDate)}</dd></div>
          <div><dt>End date</dt><dd>{formatDate(project.endDate)}</dd></div>
        </dl>
      </Card>
      <Card className={styles.stack}><h2>Delivery progress</h2>
        <Progress label="Tasks done" percent={project.progress.percent}
          detail={`${project.progress.done} of ${project.progress.total} tasks done`} />
      </Card>
    </div>
  );
}
