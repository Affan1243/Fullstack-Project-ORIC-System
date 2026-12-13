import { Link, useParams } from 'react-router-dom';
import { PageHeading } from '../../components/research/PageHeading';
import { RequestState } from '../../components/research/RequestState';
import { Breadcrumbs, Button, Card, EmptyState } from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { useRequest } from '../../hooks/useRequest';
import { detailPath, proposalList, editableStatuses } from '../../components/proposals/proposalPaths';
import { ProposalForm } from '../../components/proposals/ProposalForm';
import styles from '../../components/ui/RequestState.module.css';

export function ProposalFormPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const request = useRequest(id && detailPath(encodeURIComponent(id)));
  const proposal = request.result?.data;
  return (
    <div className={styles.page}>
      <Breadcrumbs items={[{ label: 'Proposals', to: proposalList }, { label: id ? 'Edit proposal' : 'New proposal' }]} />
      <PageHeading title={id ? 'Edit proposal' : 'New proposal'} />
      {!id ? <ProposalForm key="new" /> : <RequestState request={request} missing="Proposal unavailable">
        {proposal && (proposal.submittedById === user.id && editableStatuses.includes(proposal.status)
          ? <ProposalForm key={proposal.id} proposal={proposal} />
          : <Card><EmptyState title="Editing unavailable" description="Only the owner can edit a draft or a proposal returned for revision."
            action={<Button as={Link} to={detailPath(proposal.id)} variant="secondary">View proposal</Button>} /></Card>)}
      </RequestState>}
    </div>
  );
}
