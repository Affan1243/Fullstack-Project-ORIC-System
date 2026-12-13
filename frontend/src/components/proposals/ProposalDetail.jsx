import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, apiMessage } from '../../api/client';
import { AssignReviewers } from './AssignReviewers';
import { DecisionPanel } from './DecisionPanel';
import { EndorsementPanel } from './EndorsementPanel';
import { ProposalDocument } from './ProposalDocument';
import { ProposalStatus, proposalStatuses } from './ProposalStatus';
import { ReviewForm } from './ReviewForm';
import { ReviewSummary } from './ReviewSummary';
import { formatDate } from '../../utils/format';
import { PageHeading } from '../research/PageHeading';
import { Button, Card, Stepper, useToast } from '../ui';
import { useAuth } from '../../hooks/useAuth';
import { proposalAuthors } from '../../routes/navigation';
import { editableStatuses, detailPath, writtenFields } from './proposalPaths';
import { amount } from '../../pages/proposals/ProposalsPage';
import { fieldLabels } from './ProposalForm';
import styles from './proposals.module.css';
import sharedStyles from '../ui/RequestState.module.css';

export function ProposalDetail({ proposal, reload }) {
  const { user, role } = useAuth();
  const toast = useToast();
  const [assigning, setAssigning] = useState(false);
  const [busy, setBusy] = useState(false);
  const owner = proposal.submittedById === user.id && proposalAuthors.includes(role);
  const canEdit = owner && editableStatuses.includes(proposal.status);
  const revised = !proposal.decidedAt || new Date(proposal.updatedAt) > new Date(proposal.decidedAt);
  const needsSupervisor = role === 'RESEARCHER' && !proposal.supervisorId;
  const needsContent = !proposal.hasPdf && !writtenFields.every((key) => proposal[key]?.trim());
  const canEndorse = role === 'SUPERVISOR' && proposal.supervisorId === user.id && proposal.status === 'SUBMITTED';
  const assignment = role === 'REVIEWER' && proposal.status === 'UNDER_REVIEW'
    ? proposal.reviews.find((review) => review.reviewerId === user.id && !review.submittedAt) : null;
  const current = ({ DRAFT: 0, SUBMITTED: 1, UNDER_REVIEW: 2 })[proposal.status] ?? 3;
  const steps = [
    { label: 'Draft created', detail: formatDate(proposal.createdAt) },
    { label: 'Submitted', detail: proposal.submittedAt ? formatDate(proposal.submittedAt) : undefined },
    { label: 'Review', detail: proposal.reviews.length ? `${proposal.reviews.filter((review) => review.submittedAt).length} of ${proposal.reviews.length} submitted` : undefined },
    { label: current === 3 ? proposalStatuses[proposal.status][0] : 'Decision', detail: proposal.decidedAt ? formatDate(proposal.decidedAt) : undefined },
  ];

  async function submit() {
    setBusy(true);
    try {
      await api.post(`${detailPath(proposal.id)}/submit`);
      toast('Proposal submitted.');
      reload();
    } catch (error) {
      toast(apiMessage(error, 'Could not submit the proposal.'), 'error');
      setBusy(false);
    }
  }

  const author = proposal.submittedBy;
  return (
    <>
      <PageHeading title={proposal.title} action={<ProposalStatus status={proposal.status} />} />
      {canEdit && <div className={sharedStyles.actions}>
        <Button as={Link} to={`${detailPath(proposal.id)}/edit`} variant="secondary">Edit proposal</Button>
        <Button onClick={submit} loading={busy} disabled={!revised || needsSupervisor || needsContent}>{proposal.status === 'DRAFT' ? 'Submit proposal' : 'Resubmit proposal'}</Button>
        {needsContent && <p className={sharedStyles.muted}>Add the proposal details or upload a PDF.</p>}
        {needsSupervisor && <p className={sharedStyles.muted}>Choose a supervisor before submitting.</p>}
        {!revised && <p className={sharedStyles.muted}>Edit and save the proposal before resubmitting.</p>}
      </div>}
      {role === 'ADMIN' && proposal.status === 'SUBMITTED' && <div className={sharedStyles.actions}>
        <Button disabled={!proposal.endorsedAt} onClick={() => setAssigning(true)}>Assign reviewers</Button>
        {!proposal.endorsedAt && <p className={sharedStyles.muted}>The supervisor must endorse this proposal first.</p>}
      </div>}
      <div className={styles.detail}>
        <div className={sharedStyles.stack}>
          <Card className={sharedStyles.stack}>
            <dl className={sharedStyles.facts}>
              <div><dt>Researcher</dt><dd><Link to={`/profile/${proposal.submittedById}`}>{author.firstName} {author.lastName}</Link></dd></div>
              <div><dt>Department</dt><dd>{proposal.department}</dd></div>
              <div><dt>Requested budget</dt><dd>{amount.format(proposal.requestedBudget)}</dd></div>
              <div><dt>Duration</dt><dd>{proposal.durationMonths} months</dd></div>
              {proposal.topic && <div><dt>Topic</dt><dd>{proposal.topic}</dd></div>}
            </dl>
            {writtenFields.filter((key) => proposal[key]?.trim()).map((key) => (
              <section className={sharedStyles.prose} key={key}><h3>{fieldLabels[key]}</h3><p>{proposal[key]}</p></section>
            ))}
            {!!proposal.keywords.length && <ul className={sharedStyles.tags} aria-label="Keywords">
              {proposal.keywords.map((keyword) => <li key={keyword} className={sharedStyles.tag}>{keyword}</li>)}
            </ul>}
          </Card>
          {proposal.hasPdf && <ProposalDocument proposal={proposal} />}
          {assignment && <ReviewForm review={assignment} onSaved={reload} />}
          <ReviewSummary reviews={proposal.reviews} />
        </div>
        <aside className={sharedStyles.stack}>
          <EndorsementPanel proposal={proposal} canEndorse={canEndorse} onSaved={reload} />
          <Card className={sharedStyles.stack}><h2>Proposal timeline</h2><Stepper steps={steps} current={current} /></Card>
          {proposal.decisionNote && <Card className={sharedStyles.stack}><h2>Decision note</h2><p className={sharedStyles.prose}>{proposal.decisionNote}</p></Card>}
          {role === 'ADMIN' && proposal.status === 'UNDER_REVIEW' && <DecisionPanel proposal={proposal} onSaved={reload} />}
        </aside>
      </div>
      {assigning && <AssignReviewers proposal={proposal} onClose={() => setAssigning(false)}
        onSaved={() => { setAssigning(false); reload(); }} />}
    </>
  );
}
