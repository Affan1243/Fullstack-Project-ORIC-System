import { Link, useParams } from 'react-router-dom';
import { RequestState } from '../../components/research/RequestState';
import { Breadcrumbs, Button } from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { useRequest } from '../../hooks/useRequest';
import { detailPath, proposalList } from '../../components/proposals/proposalPaths';
import { ProposalDetail } from '../../components/proposals/ProposalDetail';
import styles from '../../components/ui/RequestState.module.css';

export function ProposalDetailPage() {
  const { id } = useParams();
  const { role } = useAuth();
  const request = useRequest(detailPath(encodeURIComponent(id)));
  const back = role === 'REVIEWER' ? '/reviews' : proposalList;
  const proposal = request.result?.data;
  return (
    <div className={styles.page}>
      <Breadcrumbs items={[{ label: role === 'REVIEWER' ? 'Review queue' : 'Proposals', to: back }, { label: 'Proposal details' }]} />
      <RequestState request={request} missing="Proposal unavailable"
        action={<Button as={Link} to={back} variant="secondary">Back to list</Button>}>
        {proposal && <ProposalDetail key={proposal.id} proposal={proposal} reload={request.reload} />}
      </RequestState>
    </div>
  );
}
