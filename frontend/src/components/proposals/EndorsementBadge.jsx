import { Badge } from '../ui';

export function EndorsementBadge({ proposal }) {
  if (proposal.endorsedAt) return <Badge tone="success">Endorsed</Badge>;
  if (proposal.status === 'SUBMITTED') return <Badge tone="warning">Awaiting endorsement</Badge>;
  if (proposal.status === 'REVISION_REQUESTED' && proposal.endorsementNote) return <Badge tone="warning">Returned by supervisor</Badge>;
  return <Badge>Not endorsed</Badge>;
}
