import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager, In } from 'typeorm';
import { AiService } from '../ai/ai.service';
import { AuditAction } from '../audit/audit-actions';
import { AuditService } from '../audit/audit.service';
import { NotificationType } from '../notifications/entities/notification.entity';
import { NotificationsService } from '../notifications/notifications.service';
import { createApprovedProject } from '../projects/projects.service';
import { Role, User } from '../users/entities/user.entity';
import { Proposal, ProposalStatus } from './entities/proposal.entity';
import { AssignReviewersDto } from './dto/assign-reviewers.dto';
import { CreateProposalDto } from './dto/create-proposal.dto';
import { DecideProposalDto } from './dto/decide-proposal.dto';
import { SubmitReviewDto } from './dto/submit-review.dto';
import { UpdateProposalDto } from './dto/update-proposal.dto';
import { Review } from './entities/review.entity';
import { validateSupervisor } from './proposal-endorsement.service';
import { notifyProposalAdmins } from './proposal-notifications';
import { assertProposalStatus, lockEditableProposal, lockProposal, proposalEditDate } from './proposal-state';

@Injectable()
export class ProposalsService {
  constructor(
    private readonly db: DataSource,
    private readonly notifications: NotificationsService,
    private readonly audit: AuditService,
    private readonly ai: AiService,
  ) {}

  async create(manager: EntityManager, user: User, fields: CreateProposalDto) {
    if (fields.supervisorId) await validateSupervisor(manager, fields.supervisorId);
    return manager.save(Proposal, manager.create(Proposal, { ...fields, submittedById: user.id }));
  }

  update(user: User, id: string, fields: UpdateProposalDto) {
    return this.db.transaction(async (manager) => {
      const proposal = await lockEditableProposal(manager, user, id);
      if (fields.supervisorId) await validateSupervisor(manager, fields.supervisorId);
      const values = Object.entries(fields).filter(([, value]) => value !== undefined);
      if (!values.length) throw new BadRequestException('Provide a proposal field to update');
      if (values.every(([key, value]) => JSON.stringify(proposal[key as keyof CreateProposalDto]) === JSON.stringify(value))) {
        return proposal;
      }
      return manager.save(Proposal, Object.assign(proposal, Object.fromEntries(values), { updatedAt: proposalEditDate(proposal) }));
    });
  }

  async submit(manager: EntityManager, user: User, id: string) {
    const proposal = await lockEditableProposal(manager, user, id);
    if (!proposal.pdfStoredName && ![proposal.abstract, proposal.objectives, proposal.methodology].every((field) => field?.trim())) {
      throw new ConflictException('Add the proposal details or upload a PDF');
    }
    const autoEndorsed = user.role === Role.SUPERVISOR || user.role === Role.ADMIN;
    if (!autoEndorsed) {
      if (!proposal.supervisorId) throw new ConflictException('Choose a supervisor before submitting');
      await validateSupervisor(manager, proposal.supervisorId);
    }
    if (proposal.status === ProposalStatus.REVISION_REQUESTED) {
      if (proposal.decidedAt && proposal.updatedAt <= proposal.decidedAt) {
        throw new ConflictException('Edit the proposal before resubmitting it');
      }
      await manager.delete(Review, { proposalId: proposal.id });
    }
    proposal.topic ??= await this.ai.topTopic({
      title: proposal.title, abstract: proposal.abstract ?? undefined, keywords: proposal.keywords,
    });
    const submittedAt = new Date();
    Object.assign(proposal, {
      status: ProposalStatus.SUBMITTED, submittedAt, decidedAt: null, decisionNote: null,
      endorsedAt: autoEndorsed ? submittedAt : null, endorsementNote: null,
    });
    if (autoEndorsed) {
      await notifyProposalAdmins(this.notifications, manager, proposal, NotificationType.PROPOSAL_ENDORSED, 'Proposal submitted and endorsed');
      if (user.role === Role.SUPERVISOR) await this.notifications.create({
        userId: user.id, type: NotificationType.PROPOSAL_ENDORSED, title: 'Proposal submitted and endorsed',
        message: proposal.title, link: `/proposals/${proposal.id}`,
      }, manager);
    } else {
      await this.notifications.create({
        userId: proposal.supervisorId!, type: NotificationType.PROPOSAL_SUBMITTED, title: 'Proposal ready for endorsement',
        message: proposal.title, link: `/proposals/${proposal.id}`,
      }, manager);
    }
    return manager.save(Proposal, proposal);
  }

  async assign(manager: EntityManager, user: User, id: string, { reviewerIds, dueDate }: AssignReviewersDto) {
    const proposal = await lockProposal(manager, id);
    assertProposalStatus(proposal, [ProposalStatus.SUBMITTED]);
    if (!proposal.endorsedAt) throw new ConflictException('Supervisor endorsement is required before assigning reviewers');
    if (dueDate < new Date().toISOString().slice(0, 10)) throw new BadRequestException('Review due date cannot be in the past');
    if (reviewerIds.includes(proposal.submittedById)) throw new ConflictException('Owners cannot review their own proposal');
    const eligible = await manager.findBy(User, { id: In(reviewerIds), role: Role.REVIEWER, isActive: true });
    if (eligible.length !== reviewerIds.length) throw new BadRequestException('Select active users with the Reviewer role');
    await manager.insert(Review, reviewerIds.map((reviewerId) => ({
      proposalId: proposal.id, reviewerId, assignedById: user.id, dueDate,
    })));
    await this.notifications.create(reviewerIds.map((userId) => ({
      userId, type: NotificationType.REVIEW_ASSIGNED, title: 'Proposal review assigned',
      message: proposal.title, link: `/proposals/${proposal.id}`,
    })), manager);
    proposal.status = ProposalStatus.UNDER_REVIEW;
    return manager.save(Proposal, proposal);
  }

  async review(manager: EntityManager, user: User, id: string, reviewId: string, scores: SubmitReviewDto) {
    const proposal = await lockProposal(manager, id);
    const review = await manager.findOneBy(Review, { id: reviewId, proposalId: proposal.id, reviewerId: user.id });
    if (!review) throw new NotFoundException('Review assignment not found');
    assertProposalStatus(proposal, [ProposalStatus.UNDER_REVIEW]);
    if (review.submittedAt) throw new ConflictException('This review has already been submitted');
    const saved = await manager.save(Review, Object.assign(review, scores, { submittedAt: new Date() }));
    await notifyProposalAdmins(this.notifications, manager, proposal, NotificationType.REVIEW_SUBMITTED, 'Proposal review submitted');
    return saved;
  }

  async decide(manager: EntityManager, id: string, decision: DecideProposalDto, actor: User, ip?: string) {
    const proposal = await lockProposal(manager, id);
    assertProposalStatus(proposal, [ProposalStatus.UNDER_REVIEW]);
    const reviews = await manager.findBy(Review, { proposalId: proposal.id });
    if (!reviews.length || reviews.some((review) => !review.submittedAt)) {
      throw new ConflictException('Wait for every assigned reviewer to submit');
    }
    const decidedAt = new Date();
    const saved = await manager.save(Proposal, Object.assign(proposal, decision, { decidedAt, updatedAt: decidedAt }));
    if (saved.status === ProposalStatus.APPROVED) {
      const projectId = await createApprovedProject(manager, saved);
      await this.audit.record(manager, {
        userId: actor.id, action: AuditAction.PROJECT_CREATE, entityType: 'Project',
        entityId: projectId, metadata: { proposalId: saved.id }, ip: ip ?? null,
      });
    }
    await this.notifications.create({
      userId: proposal.submittedById, type: NotificationType.PROPOSAL_DECIDED, title: 'Proposal decision recorded',
      message: `${proposal.title} · ${decision.status.toLowerCase().replaceAll('_', ' ')}`,
      link: `/proposals/${proposal.id}`,
    }, manager);
    return saved;
  }

}
