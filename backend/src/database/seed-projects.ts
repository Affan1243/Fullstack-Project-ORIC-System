import { EntityManager, In, IsNull } from 'typeorm';
import { Expense } from '../projects/entities/expense.entity';
import { Grant, GrantStatus } from '../projects/entities/grant.entity';
import { MemberRole, ProjectMember } from '../projects/entities/project-member.entity';
import { Project, ProjectStatus } from '../projects/entities/project.entity';
import { createApprovedProject } from '../projects/projects.service';
import { Milestone, MilestoneStatus } from '../projects/entities/milestone.entity';
import { Task, TaskPriority, TaskStatus } from '../projects/entities/task.entity';
import { Proposal, ProposalStatus } from '../proposals/entities/proposal.entity';
import { Recommendation, Review } from '../proposals/entities/review.entity';
import { Role, User } from '../users/entities/user.entity';

const archiveProposalId = 'ab350bf7-cb85-4c5c-b7d9-04d8d91e0004';
const demoId = (index: number, record: number) => `13018b62-2f0f-4a07-a8d0-0b3eb05e00${index}${record}`;
export const demoProjectProposalIds = [archiveProposalId, demoId(1, 0), demoId(2, 0)];
const demos = [
  {
    owner: 'supervisor', supervisor: 'supervisor2', member: 'researcher2', assistant: 'researcher3', funder: 'Coastal Heritage Research Council',
    milestone: 'Complete the first interview series', done: 'Approve archival consent templates',
    open: 'Transcribe interviews from the harbor district', category: 'Fieldwork',
    expense: 'Local travel and interview recording equipment', budget: 28400,
  },
  {
    owner: 'researcher', supervisor: 'supervisor2', member: 'researcher3', assistant: 'supervisor', funder: 'Urban Waters Research Fund',
    milestone: 'Establish monitoring stations', done: 'Choose upstream comparison sites',
    open: 'Calibrate the sediment sampling equipment', category: 'Equipment',
    expense: 'Three calibrated turbidity probes and mounting hardware', budget: 24600,
    title: 'Measuring sediment after urban stream restoration', department: 'Environmental Science',
    abstract: 'Track seasonal sediment loads upstream and downstream of restored stream reaches.',
    objectives: 'Estimate the change in suspended sediment and identify conditions that affect recovery.',
    methodology: 'Collect paired monthly water samples across six sites and compare them against rainfall records.',
    keywords: ['stream restoration', 'sediment'], durationMonths: 12,
  },
  {
    owner: 'supervisor2', supervisor: 'supervisor', member: 'researcher', assistant: 'researcher2', funder: 'Community Health Methods Programme',
    milestone: 'Complete clinic recruitment', done: 'Draft the clinic participation briefing',
    open: 'Schedule interviews with the clinic coordinators', category: 'Research services',
    expense: 'Transcription support for the pilot interviews', budget: 31800,
    title: 'Improving follow-up after community blood pressure screening', department: 'Public Health',
    abstract: 'Study how clinics follow up with adults who receive elevated readings at community screening events.',
    objectives: 'Identify barriers to follow-up and assess the feasibility of a standardized referral handoff.',
    methodology: 'Review de-identified referral records and interview screening staff and clinic coordinators.',
    keywords: ['preventive care', 'referrals'], durationMonths: 15,
  },
] as const;

export async function seedProjects(manager: EntityManager) {
  const handles = ['admin', 'supervisor', 'supervisor2', 'researcher', 'researcher2', 'researcher3', 'reviewer', 'reviewer2'];
  const users = await manager.findBy(User, { email: In(handles.map((handle) => `${handle}@researchhub.edu`)) });
  const ids = new Map(users.map(({ email, id }) => [email.split('@')[0], id]));
  const userId = (handle: string) => ids.get(handle)!;
  const days = (offset: number) => new Date(Date.now() + offset * 86400000);
  const date = (offset: number) => days(offset).toISOString().slice(0, 10);
  let seeded = 0;

  for (const [index, sample] of demos.entries()) {
    const proposalId = demoProjectProposalIds[index];
    const supervisorId = users.find(({ id, role, isActive }) =>
      id === userId(sample.supervisor) && role === Role.SUPERVISOR && isActive)?.id;
    if ('title' in sample) {
      const { title, abstract, objectives, methodology, keywords, department, durationMonths } = sample;
      const inserted = await manager.createQueryBuilder().insert().into(Proposal).values({
        id: proposalId, title, abstract, objectives, methodology, keywords: [...keywords], department, durationMonths,
        requestedBudget: sample.budget, submittedById: userId(sample.owner), status: ProposalStatus.APPROVED,
        submittedAt: days(-24), endorsedAt: days(-23), supervisorId,
        decidedAt: days(-14), decisionNote: 'Approved following two independent reviews.',
      }).orIgnore().returning('id').execute();
      if (inserted.raw.length) {
        await manager.insert(Review, ['reviewer', 'reviewer2'].map((handle) => ({
          proposalId, reviewerId: userId(handle), assignedById: userId('admin'),
          dueDate: date(-15), submittedAt: days(-16), originality: 4, feasibility: 4, impact: 5, budget: 4,
          comments: 'The methods and requested resources are appropriate for the objectives.',
          recommendation: Recommendation.APPROVE,
        })));
      }
    }

    const proposal = await manager.findOne(Proposal, {
      where: { id: proposalId, status: ProposalStatus.APPROVED }, lock: { mode: 'pessimistic_write' },
    });
    if (!proposal) continue;
    if (!proposal.supervisorId && supervisorId) {
      await manager.update(Proposal, proposal.id, { supervisorId, updatedAt: () => '"updatedAt"' });
      proposal.supervisorId = supervisorId;
    }
    const projectId = (await manager.findOneBy(Project, { proposalId }))?.id ?? await createApprovedProject(manager, proposal);
    if (proposal.supervisorId) await manager.update(Project, { id: projectId, supervisorId: IsNull() },
      { supervisorId: proposal.supervisorId, updatedAt: () => '"updatedAt"' });
    const grantId = demoId(index, 1);
    if (await manager.existsBy(Grant, { id: grantId })) continue;
    seeded += 1;
    await manager.update(Project, projectId, { status: index === 2 ? ProjectStatus.ON_HOLD : ProjectStatus.ACTIVE });
    await manager.createQueryBuilder().insert().into(ProjectMember).values([
      { projectId, userId: userId(sample.member), role: MemberRole.CO_INVESTIGATOR },
      { projectId, userId: userId(sample.assistant), role: MemberRole.ASSISTANT },
    ]).orIgnore().execute();
    await manager.insert(Grant, {
      id: grantId, projectId, funderName: sample.funder, amount: sample.budget, awardedDate: date(-12), status: GrantStatus.AWARDED,
    });
    await manager.insert(Expense, {
      grantId, amount: [1275.50, 3580, 2040.75][index], category: sample.category,
      description: sample.expense, spentOn: date(-4), recordedById: proposal.submittedById,
    });
    const milestoneId = demoId(index, 2);
    await manager.insert(Milestone, {
      id: milestoneId, projectId, title: sample.milestone, dueDate: date(21),
      description: 'Complete the first round of delivery work and review the results with the team.',
      status: MilestoneStatus.IN_PROGRESS,
    });
    await manager.insert(Task, [
      { projectId, milestoneId, title: sample.done, description: 'Reviewed by the project lead and shared with the team.',
        assigneeId: proposal.submittedById, dueDate: date(-7), status: TaskStatus.DONE, priority: TaskPriority.MEDIUM },
      { projectId, milestoneId, title: sample.open, description: 'Record the results and flag any changes the team needs to make.',
        assigneeId: userId(sample.assistant), dueDate: date(index === 1 ? -2 : 9),
        status: TaskStatus.IN_PROGRESS, priority: TaskPriority.HIGH },
    ]);
  }
  return seeded;
}
