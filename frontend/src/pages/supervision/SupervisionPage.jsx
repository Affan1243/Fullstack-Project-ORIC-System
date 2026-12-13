import { useState } from 'react';
import { PageHeading } from '../../components/research/PageHeading';
import { Tabs } from '../../components/ui';
import { SupervisedProjects } from '../../components/supervision/SupervisedProjects';
import { SupervisedProposals } from '../../components/supervision/SupervisedProposals';
import styles from '../../components/supervision/supervision.module.css';
import sharedStyles from '../../components/ui/RequestState.module.css';

export function SupervisionPage() {
  const [tab, setTab] = useState('proposals');
  const tabs = [
    { value: 'proposals', label: 'Proposals to endorse', content: tab === 'proposals' ? <SupervisedProposals /> : null },
    { value: 'projects', label: 'Supervised projects', content: tab === 'projects' ? <SupervisedProjects /> : null },
  ];
  return (
    <div className={sharedStyles.page}>
      <PageHeading title="Supervision" description="Endorse research proposals and monitor your supervised projects." />
      <div className={styles.tabs}><Tabs tabs={tabs} value={tab} onChange={setTab} label="Supervision sections" /></div>
    </div>
  );
}
