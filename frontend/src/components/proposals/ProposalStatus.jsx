import { Badge } from '../ui';

export const proposalStatuses = {
  DRAFT: ['Draft', 'neutral'],
  SUBMITTED: ['Submitted', 'info'],
  UNDER_REVIEW: ['Under review', 'warning'],
  APPROVED: ['Approved', 'success'],
  REJECTED: ['Rejected', 'danger'],
  REVISION_REQUESTED: ['Revision requested', 'warning'],
};

export function ProposalStatus({ status }) {
  const [label, tone] = proposalStatuses[status];
  return <Badge tone={tone}>{label}</Badge>;
}
