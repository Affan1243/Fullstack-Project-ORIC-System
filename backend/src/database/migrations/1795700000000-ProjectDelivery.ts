import { MigrationInterface, QueryRunner } from 'typeorm';

export class ProjectDelivery1795700000000 implements MigrationInterface {
  async up(db: QueryRunner): Promise<void> {
    await db.query("CREATE TYPE project_status AS ENUM ('PLANNING', 'ACTIVE', 'ON_HOLD', 'COMPLETED', 'CANCELLED')");
    await db.query("CREATE TYPE project_member_role AS ENUM ('LEAD', 'CO_INVESTIGATOR', 'ASSISTANT', 'MEMBER')");
    await db.query("CREATE TYPE grant_status AS ENUM ('PENDING', 'AWARDED', 'CLOSED')");
    await db.query("CREATE TYPE milestone_status AS ENUM ('PENDING', 'IN_PROGRESS', 'COMPLETED')");
    await db.query("CREATE TYPE task_priority AS ENUM ('LOW', 'MEDIUM', 'HIGH')");
    await db.query("CREATE TYPE task_status AS ENUM ('TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE')");
    await db.query(`CREATE TABLE projects (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      title varchar(180) NOT NULL,
      summary text NOT NULL,
      status project_status NOT NULL DEFAULT 'PLANNING',
      "startDate" date NOT NULL,
      "endDate" date NOT NULL,
      "proposalId" uuid CONSTRAINT "FK_projects_proposal" REFERENCES proposals(id),
      "leadId" uuid NOT NULL CONSTRAINT "FK_projects_lead" REFERENCES users(id),
      "createdAt" timestamptz NOT NULL DEFAULT now(),
      "updatedAt" timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT "REL_0f7a768dc04b2445b85719f70d" UNIQUE ("proposalId"),
      CONSTRAINT "CHK_projects_dates" CHECK ("endDate" >= "startDate")
    )`);
    await db.query('CREATE INDEX "IDX_projects_status_updated" ON projects (status, "updatedAt")');
    await db.query(`CREATE TABLE project_members (
      "projectId" uuid NOT NULL CONSTRAINT "FK_project_members_project" REFERENCES projects(id) ON DELETE CASCADE,
      "userId" uuid NOT NULL CONSTRAINT "FK_project_members_user" REFERENCES users(id),
      role project_member_role NOT NULL,
      "joinedAt" timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY ("projectId", "userId")
    )`);
    await db.query(`CREATE UNIQUE INDEX "UQ_project_members_lead" ON project_members ("projectId") WHERE role = 'LEAD'`);
    await db.query('CREATE INDEX "IDX_project_members_user" ON project_members ("userId")');
    await db.query(`CREATE TABLE grants (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      "projectId" uuid NOT NULL CONSTRAINT "FK_grants_project" REFERENCES projects(id) ON DELETE CASCADE,
      "funderName" varchar(160) NOT NULL,
      amount numeric(12,2) NOT NULL CONSTRAINT "CHK_grants_amount" CHECK (amount > 0),
      currency varchar(3) NOT NULL DEFAULT 'USD',
      "awardedDate" date NOT NULL,
      status grant_status NOT NULL
    )`);
    await db.query('CREATE INDEX "IDX_grants_project_awarded" ON grants ("projectId", "awardedDate")');
    await db.query(`CREATE TABLE expenses (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      "grantId" uuid NOT NULL CONSTRAINT "FK_expenses_grant" REFERENCES grants(id) ON DELETE CASCADE,
      amount numeric(12,2) NOT NULL CONSTRAINT "CHK_expenses_amount" CHECK (amount > 0),
      category varchar(80) NOT NULL,
      description text NOT NULL,
      "spentOn" date NOT NULL,
      "recordedById" uuid NOT NULL CONSTRAINT "FK_expenses_recorder" REFERENCES users(id)
    )`);
    await db.query('CREATE INDEX "IDX_expenses_grant_date" ON expenses ("grantId", "spentOn")');
    await db.query(`CREATE TABLE milestones (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      "projectId" uuid NOT NULL CONSTRAINT "FK_milestones_project" REFERENCES projects(id) ON DELETE CASCADE,
      title varchar(180) NOT NULL,
      description text NOT NULL,
      "dueDate" date NOT NULL,
      status milestone_status NOT NULL DEFAULT 'PENDING'
    )`);
    await db.query('CREATE INDEX "IDX_milestones_project_due" ON milestones ("projectId", "dueDate")');
    await db.query(`CREATE TABLE tasks (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      "projectId" uuid NOT NULL CONSTRAINT "FK_tasks_project" REFERENCES projects(id) ON DELETE CASCADE,
      "milestoneId" uuid CONSTRAINT "FK_tasks_milestone" REFERENCES milestones(id) ON DELETE SET NULL,
      title varchar(180) NOT NULL,
      description text NOT NULL,
      "assigneeId" uuid CONSTRAINT "FK_tasks_assignee" REFERENCES users(id) ON DELETE SET NULL,
      priority task_priority NOT NULL DEFAULT 'MEDIUM',
      status task_status NOT NULL DEFAULT 'TODO',
      "dueDate" date NOT NULL,
      "createdAt" timestamptz NOT NULL DEFAULT now()
    )`);
    await db.query('CREATE INDEX "IDX_tasks_project_due" ON tasks ("projectId", "dueDate")');
    await db.query('CREATE INDEX "IDX_tasks_project_assignee" ON tasks ("projectId", "assigneeId")');
    await db.query('CREATE INDEX "IDX_tasks_milestone" ON tasks ("milestoneId")');
    await db.query(`WITH approved AS (
      SELECT id, title, abstract, "submittedById", "durationMonths",
        COALESCE("decidedAt"::date, CURRENT_DATE) AS started
      FROM proposals WHERE status = 'APPROVED'
    ), created AS (
      INSERT INTO projects (title, summary, "startDate", "endDate", "proposalId", "leadId")
      SELECT title, abstract, started, (started + make_interval(months => "durationMonths"))::date, id, "submittedById"
      FROM approved RETURNING id, "leadId"
    )
    INSERT INTO project_members ("projectId", "userId", role)
    SELECT id, "leadId", 'LEAD' FROM created`);
  }

  async down(db: QueryRunner): Promise<void> {
    await db.query('DROP TABLE tasks, milestones, expenses, grants, project_members, projects');
    await db.query('DROP TYPE task_status, task_priority, milestone_status, grant_status, project_member_role, project_status');
  }
}
