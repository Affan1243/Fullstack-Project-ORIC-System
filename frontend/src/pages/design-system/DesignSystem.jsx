import { useState } from 'react';
import { BookOpen, FileText, FolderKanban, Plus, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Brand } from '../../components/auth/Brand';
import { Badge, Breadcrumbs, Button, Card, EmptyState, ErrorNotice, Skeleton, StatCard, Stepper, Tabs, useToast } from '../../components/ui';
import { Section } from '../../components/design-system/Section';
import { statuses, steps } from '../../components/design-system/examples';
import { FormExample } from '../../components/design-system/FormExample';
import { OverlayExamples } from '../../components/design-system/OverlayExamples';
import { ResearchTable } from '../../components/design-system/ResearchTable';
import styles from '../../components/design-system/design-system.module.css';

const sections = [
  ['foundations', 'Foundations'], ['forms', 'Forms & controls'],
  ['feedback', 'Feedback & overlays'], ['records', 'Research records'],
];

const palette = [
  ['navy', 'Navy'], ['primary', 'Indigo'], ['canvas', 'Canvas'], ['border', 'Border'],
  ['success', 'Success'], ['warning', 'Warning'], ['danger', 'Danger'], ['info', 'Info'],
];

const tabs = [
  { value: 'summary', label: 'Summary', content: 'Researchers can track submission, review, and decisions from one workspace.' },
  { value: 'activity', label: 'Activity', content: 'The proposal was submitted to the review panel.' },
];

export default function DesignSystem() {
  const toast = useToast();
  const [tab, setTab] = useState('summary');
  return (
    <>
      <header className={styles.topbar}>
        <div><Brand to="/dashboard" /><Button as={Link} to="/dashboard" size="sm" variant="ghost">Go to workspace</Button></div>
      </header>
      <main className={styles.layout}>
        <nav className={styles.index} aria-label="Design system sections">
          {sections.map(([id, label]) => <a key={id} href={`#${id}`}>{label}</a>)}
        </nav>
        <div className={styles.content}>
          <header className={styles.heading}>
            <Breadcrumbs items={[{ label: 'ResearchHub', to: '/dashboard' }, { label: 'Design system' }]} />
            <h1>Design system</h1>
            <p>Shared styles and components for the ResearchHub workspace.</p>
          </header>
          <Section id="foundations" title="Foundations">
            <Card><h3>Color palette</h3><ul className={styles.palette}>
              {palette.map(([token, label]) => (
                <li key={token}><span style={{ background: `var(--${token})` }} /><strong>{label}</strong><code>--{token}</code></li>
              ))}
            </ul></Card>
            <div className={styles.pair}>
              <Card className={styles.stack}><h3>Typography</h3>
                <p className={styles.typeLarge}>Research together.</p>
                <p>Inter is used for headings, body text, form labels, and data.</p>
              </Card>
              <Card className={styles.stack}><h3>Statuses</h3>
                <div className={styles.row}>{Object.entries(statuses).map(([name, tone]) => <Badge key={name} tone={tone}>{name}</Badge>)}</div>
              </Card>
            </div>
          </Section>
          <Section id="forms" title="Forms & controls">
            <div className={styles.pair}>
              <FormExample />
              <Card className={styles.stack}>
                <h3>Buttons</h3>
                <div className={styles.row}>
                  <Button onClick={() => toast('Primary action selected.')}><Plus size={16} />Primary</Button>
                  <Button variant="secondary" onClick={() => toast('Secondary action selected.', 'info')}>Secondary</Button>
                  <Button variant="ghost" onClick={() => toast('Ghost action selected.', 'info')}>Ghost</Button>
                </div>
                <div className={styles.row}>
                  <Button size="sm" variant="danger" onClick={() => toast('Danger action selected.', 'error')}>Small danger</Button>
                  <Button loading>Saving…</Button>
                  <Button disabled variant="secondary">Disabled</Button>
                </div>
                <h3>Tabs</h3>
                <Tabs tabs={tabs} value={tab} onChange={setTab} label="Proposal details" />
              </Card>
            </div>
          </Section>
          <Section id="feedback" title="Feedback & overlays">
            <div className={styles.pair}>
              <OverlayExamples />
              <Card className={styles.stack}>
                <h3>Feedback states</h3>
                <ErrorNotice>Proposal details could not be loaded.</ErrorNotice>
                <Button variant="secondary" size="sm" onClick={() => toast('Your changes were saved.')}>Show success toast</Button>
                <div className={styles.skeletons} aria-label="Skeleton example"><Skeleton width="72%" /><Skeleton width="45%" /></div>
                <EmptyState icon={Search} title="No matching proposals" description="Try a different keyword to see more results."
                  action={<Button variant="ghost" size="sm" onClick={() => toast('Example search reset.', 'info')}>Reset search</Button>} />
              </Card>
            </div>
          </Section>
          <Section id="records" title="Research records">
            <div className={styles.metrics}>
              <StatCard label="Proposals this year" value="24" detail="Across five departments" icon={FileText} />
              <StatCard label="Active projects" value="12" detail="Three in fieldwork" icon={FolderKanban} />
              <StatCard label="Publications" icon={BookOpen} loading />
            </div>
            <ResearchTable />
            <Card className={styles.stack}><h3>Review timeline</h3><Stepper steps={steps} current={1} /></Card>
          </Section>
        </div>
      </main>
    </>
  );
}
