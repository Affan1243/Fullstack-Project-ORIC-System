import * as bcrypt from 'bcrypt';
import { validate } from 'class-validator';
import { EntityManager, In, IsNull } from 'typeorm';
import { RegisterDto } from '../auth/dto/register.dto';
import { Notification, NotificationType } from '../notifications/entities/notification.entity';
import { Proposal, ProposalStatus } from '../proposals/entities/proposal.entity';
import { Recommendation, Review } from '../proposals/entities/review.entity';
import { Role, User } from '../users/entities/user.entity';
import db from './data-source';
import { seedProjects } from './seed-projects';
import { seedResearchOutputs } from './seed-research';

const accounts = [
  ['admin', 'Abdullah', 'Yousaf', Role.ADMIN],
  ['supervisor', 'Saifullah', 'Jadoon', Role.SUPERVISOR],
  ['supervisor2', 'Ali', 'Ahmed', Role.SUPERVISOR],
  ['researcher', 'Azlan', 'Khan', Role.RESEARCHER],
  ['researcher2', 'Muhammad', 'Faisal', Role.RESEARCHER],
  ['researcher3', 'Syed', 'Fakhir', Role.RESEARCHER],
  ['reviewer', 'Muhammad', 'Rayyan', Role.REVIEWER],
  ['reviewer2', 'Affan', 'Mashab', Role.REVIEWER],
] as const;

const proposals = [
  [ProposalStatus.DRAFT, 'researcher', 'Mapping shade and heat exposure along school routes', 'Environmental Science', ' urban heat,walkability',
    'Street-level measurements can reveal heat risks missed by citywide averages.',
    'Identify the hottest routes and assess where trees or shelters would reduce exposure.',
    'Log temperature and shade along twelve routes in the morning and late afternoon.', 18400, 9],
  [ProposalStatus.SUBMITTED, 'researcher', 'Detecting early groundwater salinity with low-cost sensors', 'Environmental Science', 'water quality,sensors',
    'Small farming communities need an affordable way to spot rising salinity between laboratory tests.',
    'Compare field sensor readings with laboratory measurements across three watersheds.',
    'Install monitored probes at nine wells and collect paired monthly water samples.', 36750, 12],
  [ProposalStatus.UNDER_REVIEW, 'researcher2', 'Language access during remote primary care visits', 'Public Health', 'telehealth,language access',
    'Patients who use interpreters can face additional barriers to remote appointments.',
    'Measure delays, incomplete visits, and patient experiences by interpretation method.',
    'Compare de-identified appointment data and interview consenting patients and clinic staff.', 42500, 15],
  [ProposalStatus.APPROVED, 'supervisor', 'A digital archive of coastal oral histories', 'Digital Humanities', 'oral history,community archives',
    'Recorded histories document changing fishing practices and coastal landscapes.',
    'Create an indexed collection with rights and access terms agreed with contributors.',
    'Record twenty interviews, transcribe them, and review metadata with a community advisory group.', 28400, 10],
  [ProposalStatus.REJECTED, 'researcher3', 'Comparing public awareness of flood warning channels', 'Geography', 'flood risk,emergency communication',
    'Local alerts use several channels, and their reach across rural communities is uneven.',
    'Estimate how many households receive, understand, and act on the warnings.',
    'Survey households in four flood-prone districts and compare the reported alert channels.', 21900, 8],
  [ProposalStatus.REVISION_REQUESTED, 'researcher', 'Soil carbon recovery in community-managed gardens', 'Environmental Science', 'soil carbon,urban gardens',
    'Community gardens offer a way to study how composting affects urban soils.',
    'Compare soil carbon and moisture retention across gardens with different compost regimes.',
    'Collect soil cores quarterly and compare results with nearby unmanaged plots.', 31850, 18],
] as const;

const proposalSupervisors = ['supervisor', 'supervisor', 'supervisor2', 'supervisor2', 'supervisor', 'supervisor'];

async function seedProposals(manager: EntityManager) {
  const domain = '@researchhub.edu';
  const users = await manager.findBy(User, { email: In(accounts.map(([name]) => name + domain)) });
  const ids = new Map(users.map(({ email, id }) => [email, id]));
  const userId = (handle: string) => ids.get(handle + domain)!;
  const days = (offset: number) => new Date(Date.now() + offset * 86400000);
  let created = 0;

  for (const [index, [status, author, title, department, keywords, abstract, objectives, methodology, requestedBudget, durationMonths]] of proposals.entries()) {
    const id = `ab350bf7-cb85-4c5c-b7d9-04d8d91e000${index + 1}`;
    const final = index >= 3;
    const decidedAt = final ? days(-2) : null;
    const submittedAt = index === 0 ? null : days(-8 - index);
    const supervisorId = users.find(({ email, role, isActive }) =>
      email === proposalSupervisors[index] + domain && role === Role.SUPERVISOR && isActive)?.id;
    const notes = ['The interview and archive plans meet the program criteria.',
      'The recruitment plan cannot support the proposed district-level comparisons.',
      'Add baseline soil measurements and explain how you will match the comparison plots.'];
    const inserted = await manager.createQueryBuilder().insert().into(Proposal).values({
      id, status, title, department, keywords: keywords.trim().split(','), abstract, objectives, methodology,
      requestedBudget, durationMonths, submittedById: userId(author), createdAt: days(-14 - index),
      submittedAt, decidedAt, supervisorId,
      endorsedAt: index >= 2 ? submittedAt : null,
      updatedAt: decidedAt ?? days(-1), decisionNote: final ? notes[index - 3] : null,
    }).orIgnore().returning('id').execute();
    const link = `/proposals/${id}`;
    if (supervisorId) {
      const pending = index === 1 && (inserted.raw.length || (await manager.update(Proposal,
        { id, status: ProposalStatus.SUBMITTED, supervisorId: IsNull() },
        { supervisorId, endorsedAt: null, updatedAt: () => '"updatedAt"' })).affected);
      if (!inserted.raw.length) await manager.update(Proposal, { id, supervisorId: IsNull() },
        { supervisorId, updatedAt: () => '"updatedAt"' });
      if (pending) await manager.insert(Notification, {
        userId: supervisorId, type: NotificationType.PROPOSAL_SUBMITTED, title: 'Proposal ready for endorsement', message: title, link,
      });
    }
    if (!inserted.raw.length) continue;
    created += 1;
    if (index >= 2) {
      await manager.insert(Review, ['reviewer', 'reviewer2'].map((reviewer, position) => ({
        proposalId: id, reviewerId: userId(reviewer), assignedById: userId('admin'),
        dueDate: days(index === 2 ? 7 : -3).toISOString().slice(0, 10),
        ...(final || position === 0 ? {
          originality: 4, feasibility: index === 4 ? 2 : 4, impact: 4, budget: 3,
          comments: final ? notes[index - 3] : 'The comparison groups are well-defined. Clarify how missing appointment records will be handled.',
          recommendation: [Recommendation.REVISE, Recommendation.APPROVE, Recommendation.REJECT, Recommendation.REVISE][index - 2],
          submittedAt: days(-4),
        } : {}),
      })));
    }
    if (index === 2) await manager.insert(Notification, ['reviewer', 'reviewer2'].map((reviewer) => ({
      userId: userId(reviewer), type: NotificationType.REVIEW_ASSIGNED,
      title: 'Proposal review assigned', message: title, link,
    })));
    if (index === 5) await manager.insert(Notification, {
      userId: userId(author), type: NotificationType.PROPOSAL_DECIDED, title: 'Proposal decision recorded', message: title, link,
    });
  }
  return created;
}

async function seed() {
  if (process.env.NODE_ENV === 'production') throw new Error('Demo accounts can only be seeded outside production');
  const password = process.env.SEED_PASSWORD;
  const example = Object.assign(new RegisterDto(), {
    email: 'admin@researchhub.edu', firstName: 'Maya', lastName: 'Chen', password,
  });
  if ((await validate(example)).length || !password) {
    throw new Error('SEED_PASSWORD must meet the registration password policy');
  }
  const passwordHash = await bcrypt.hash(password, 12);
  await db.initialize();
  try {
    const result = await db.createQueryBuilder().insert().into(User).values(
      accounts.map(([handle, firstName, lastName, role]) => ({
        email: `${handle}@researchhub.edu`, firstName, lastName, role, passwordHash,
      })),
    ).orIgnore().returning('id').execute();
    console.log(`Created ${result.raw.length} of ${accounts.length} demo accounts. Existing accounts were preserved.`);
    const created = await db.transaction(seedProposals);
    console.log(`Created ${created} of ${proposals.length} demo proposals. Existing proposals were preserved.`);
    console.log(`Seeded ${await db.transaction(seedProjects)} demo project workspaces.`);
    const { documents, publications } = await seedResearchOutputs(db);
    console.log(`Seeded ${documents} demo documents and ${publications} demo publications.`);
  } finally {
    await db.destroy();
  }
}

seed().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
