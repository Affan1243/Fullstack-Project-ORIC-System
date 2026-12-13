import { ConflictException, ForbiddenException, Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { NotificationType } from '../notifications/entities/notification.entity';
import { NotificationsService } from '../notifications/notifications.service';
import { Role, User } from '../users/entities/user.entity';
import { Proposal, ProposalStatus } from './entities/proposal.entity';
import { notifyProposalAdmins } from './proposal-notifications';
import { assertProposalStatus, lockProposal } from './proposal-state';

export async function validateSupervisor(manager: EntityManager, id: string) {
  const supervisor = await manager.findOne(User, {
    where: { id, role: Role.SUPERVISOR, isActive: true }, lock: { mode: 'pessimistic_read' },
  });
  if (!supervisor) throw new ConflictException('Select an active supervisor');
}

@Injectable()
export class ProposalEndorsementService {
  constructor(private readonly notifications: NotificationsService) {}

  async endorse(manager: EntityManager, user: User, id: string, note?: string) {
    const proposal = await this.assignedSubmission(manager, user, id);
    if (proposal.endorsedAt) throw new ConflictException('This proposal is already endorsed');
    proposal.endorsedAt = new Date();
    proposal.endorsementNote = note ?? null;
    const saved = await manager.save(Proposal, proposal);
    await this.notifyAuthor(manager, saved, NotificationType.PROPOSAL_ENDORSED, 'Proposal endorsed');
    await notifyProposalAdmins(this.notifications, manager, saved, NotificationType.PROPOSAL_ENDORSED, 'Proposal endorsed');
    return saved;
  }

  async returnForRevision(manager: EntityManager, user: User, id: string, note: string) {
    const proposal = await this.assignedSubmission(manager, user, id);
    const decidedAt = new Date();
    const saved = await manager.save(Proposal, Object.assign(proposal, {
      status: ProposalStatus.REVISION_REQUESTED, endorsedAt: null, endorsementNote: note, decidedAt, updatedAt: decidedAt,
    }));
    await this.notifyAuthor(manager, saved, NotificationType.PROPOSAL_RETURNED, 'Supervisor returned your proposal');
    return saved;
  }

  private async assignedSubmission(manager: EntityManager, user: User, id: string) {
    const proposal = await lockProposal(manager, id);
    if (user.role !== Role.SUPERVISOR || proposal.supervisorId !== user.id) {
      throw new ForbiddenException('Only the assigned supervisor can act on this proposal');
    }
    assertProposalStatus(proposal, [ProposalStatus.SUBMITTED]);
    return proposal;
  }

  private notifyAuthor(manager: EntityManager, proposal: Proposal, type: NotificationType, title: string) {
    return this.notifications.create({
      userId: proposal.submittedById, title, type, message: proposal.title, link: `/proposals/${proposal.id}`,
    }, manager);
  }
}
