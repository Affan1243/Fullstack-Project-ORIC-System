import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { Proposal, ProposalStatus } from './entities/proposal.entity';

export async function lockProposal(manager: EntityManager, id: string) {
  const proposal = await manager.findOne(Proposal, { where: { id }, lock: { mode: 'pessimistic_write' } });
  if (!proposal) throw new NotFoundException('Proposal not found');
  return proposal;
}

export function assertProposalStatus(proposal: Proposal, allowed: ProposalStatus[]) {
  if (!allowed.includes(proposal.status)) {
    throw new ConflictException(`This action is unavailable while the proposal is ${proposal.status.toLowerCase().replaceAll('_', ' ')}`);
  }
}

export async function lockEditableProposal(manager: EntityManager, user: User, id: string) {
  const proposal = await lockProposal(manager, id);
  if (proposal.submittedById !== user.id) throw new ForbiddenException('Only the proposal owner can make this change');
  assertProposalStatus(proposal, [ProposalStatus.DRAFT, ProposalStatus.REVISION_REQUESTED]);
  return proposal;
}

export const proposalEditDate = (proposal: Proposal) => new Date(Math.max(Date.now(), (proposal.decidedAt?.getTime() ?? 0) + 1));
