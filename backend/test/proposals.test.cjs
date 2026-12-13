const assert = require('node:assert/strict');
const test = require('node:test');
const { Proposal, ProposalStatus: Status } = require('../dist/proposals/entities/proposal.entity');
const { Review } = require('../dist/proposals/entities/review.entity');
const { ProposalsService } = require('../dist/proposals/proposals.service');
const { ProposalEndorsementService } = require('../dist/proposals/proposal-endorsement.service');
const { Role, User } = require('../dist/users/entities/user.entity');

const owner = { id: 'owner', role: Role.RESEARCHER };
const admin = { id: 'admin', role: Role.ADMIN };
const supervisor = { id: 'supervisor', role: Role.SUPERVISOR, isActive: true };
const first = { id: 'reviewer-one', role: Role.REVIEWER };
const second = { id: 'reviewer-two', role: Role.REVIEWER };
const conflict = (error) => error.getStatus() === 409;
const scores = { originality: 4, feasibility: 4, impact: 4, budget: 4, comments: 'Clarify sampling.', recommendation: 'REVISE' };

function workflow() {
  const proposal = {
    id: 'proposal', title: 'Heat exposure', submittedById: owner.id, status: Status.DRAFT, supervisorId: supervisor.id,
    abstract: 'Study heat exposure.', objectives: 'Measure outdoor temperatures.', methodology: 'Collect field measurements.',
    keywords: ['heat exposure'],
  };
  let reviews = [];
  const manager = {
    findOne: async (entity, { where, lock }) => {
      if (entity === User) {
        assert.equal(lock.mode, 'pessimistic_read');
        return Object.entries(where).every(([key, value]) => supervisor[key] === value) ? supervisor : null;
      }
      assert.equal(entity, Proposal);
      assert.equal(lock.mode, 'pessimistic_write');
      return where.id === proposal.id ? proposal : null;
    },
    findBy: async (entity, where) => {
      if (entity === Review) return reviews.filter(({ proposalId }) => proposalId === where.proposalId);
      assert.equal(entity, User);
      return where.role === Role.ADMIN ? [admin] : [first, second];
    },
    findOneBy: async (_entity, where) => reviews.find((review) => Object.entries(where).every(([key, value]) => review[key] === value)),
    insert: async (_entity, records) => { reviews = records.map((review) => ({ ...review, id: review.reviewerId })); },
    delete: async (_entity, { proposalId }) => { reviews = reviews.filter((review) => review.proposalId !== proposalId); },
    save: async (_entity, row) => row,
  };
  const db = { transaction: (run) => run(manager) };
  const notifications = { create: async () => {} };
  const classified = [];
  const service = new ProposalsService(db, notifications, {}, { topTopic: async (input) => { classified.push(input); return null; } });
  return { service, manager, proposal, classified, endorsements: new ProposalEndorsementService(notifications) };
}

test('submit accepts written details or a PDF and rejects incomplete content', async () => {
  const written = workflow();
  assert.equal((await written.service.submit(written.manager, owner, written.proposal.id)).status, Status.SUBMITTED);
  assert.equal(written.classified[0].abstract, written.proposal.abstract);

  const { service, manager, proposal, classified } = workflow();
  const missingContent = (error) => conflict(error) && error.message === 'Add the proposal details or upload a PDF';
  proposal.methodology = null;
  await assert.rejects(service.submit(manager, owner, proposal.id), missingContent);
  Object.assign(proposal, { abstract: null, objectives: null });
  await assert.rejects(service.submit(manager, owner, proposal.id), missingContent);
  assert.equal(classified.length, 0);
  assert.equal(proposal.status, Status.DRAFT);

  proposal.pdfStoredName = 'stored-uuid';
  assert.equal((await service.submit(manager, owner, proposal.id)).status, Status.SUBMITTED);
  assert.deepEqual(classified, [{ title: proposal.title, abstract: undefined, keywords: proposal.keywords }]);
});

test('only the owner submits a draft and admin assigns reviews once per round', async () => {
  const { service, manager, proposal, endorsements } = workflow();
  const assignment = { reviewerIds: [first.id, second.id], dueDate: '2027-02-01' };
  await assert.rejects(service.assign(manager, admin, proposal.id, assignment), conflict);
  await assert.rejects(service.submit(manager, first, proposal.id), (error) => error.getStatus() === 403);
  proposal.supervisorId = null;
  await assert.rejects(service.submit(manager, owner, proposal.id), conflict);
  proposal.supervisorId = supervisor.id;
  assert.equal((await service.submit(manager, owner, proposal.id)).status, Status.SUBMITTED);
  await assert.rejects(service.submit(manager, owner, proposal.id), conflict);
  await assert.rejects(service.assign(manager, admin, proposal.id, assignment), conflict);
  await assert.rejects(endorsements.endorse(manager, { ...supervisor, id: 'another' }, proposal.id), (error) => error.getStatus() === 403);
  await endorsements.endorse(manager, supervisor, proposal.id);
  await assert.rejects(endorsements.endorse(manager, supervisor, proposal.id), conflict);
  await assert.rejects(service.assign(manager, admin, proposal.id, { ...assignment, reviewerIds: [owner.id] }), conflict);
  assert.equal((await service.assign(manager, admin, proposal.id, assignment)).status, Status.UNDER_REVIEW);
  await assert.rejects(service.assign(manager, admin, proposal.id, assignment), conflict);
  await assert.rejects(service.update(owner, proposal.id, { title: 'Revised study' }), conflict);
});

test('all reviews are required and a revision must change before starting a new round', async () => {
  const { service, manager, proposal, endorsements } = workflow();
  const decision = { status: Status.REVISION_REQUESTED, decisionNote: 'Clarify sampling.' };
  await service.submit(manager, owner, proposal.id);
  await endorsements.endorse(manager, supervisor, proposal.id);
  await service.assign(manager, admin, proposal.id, { reviewerIds: [first.id, second.id], dueDate: '2027-02-01' });
  await service.review(manager, first, proposal.id, first.id, scores);
  await assert.rejects(service.review(manager, first, proposal.id, first.id, scores), conflict);
  await assert.rejects(service.decide(manager, proposal.id, decision, admin), conflict);
  await service.review(manager, second, proposal.id, second.id, scores);
  assert.equal((await service.decide(manager, proposal.id, decision, admin)).status, Status.REVISION_REQUESTED);
  await assert.rejects(service.submit(manager, owner, proposal.id), conflict);
  await service.update(owner, proposal.id, { title: 'Heat exposure and sampling' });
  assert.equal((await service.submit(manager, owner, proposal.id)).status, Status.SUBMITTED);
  assert.equal(proposal.endorsedAt, null);
  assert.deepEqual(await manager.findBy(Review, { proposalId: proposal.id }), []);
});

test('supervisor and administrator authors are endorsed on submit', async () => {
  for (const actor of [supervisor, admin]) {
    const { service, manager, proposal } = workflow();
    Object.assign(proposal, { submittedById: actor.id, supervisorId: null });
    const submitted = await service.submit(manager, actor, proposal.id);
    assert.equal(submitted.status, Status.SUBMITTED);
    assert.equal(submitted.endorsedAt, submitted.submittedAt);
  }
});
