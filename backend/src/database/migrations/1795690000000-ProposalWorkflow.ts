import { MigrationInterface, QueryRunner } from 'typeorm';

export class ProposalWorkflow1795690000000 implements MigrationInterface {
  async up(db: QueryRunner): Promise<void> {
    await db.query(`ALTER TABLE users
      ADD COLUMN title varchar(100),
      ADD COLUMN department varchar(120),
      ADD COLUMN bio text,
      ADD COLUMN orcid varchar(19),
      ADD COLUMN "researchInterests" text[] NOT NULL DEFAULT '{}'`);
    await db.query(`CREATE TYPE proposal_status AS ENUM
      ('DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'REVISION_REQUESTED')`);
    await db.query(`CREATE TYPE review_recommendation AS ENUM ('APPROVE', 'REJECT', 'REVISE')`);
    await db.query(`CREATE TABLE proposals (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      title varchar(180) NOT NULL,
      abstract text NOT NULL,
      objectives text NOT NULL,
      methodology text NOT NULL,
      keywords text[] NOT NULL DEFAULT '{}',
      "requestedBudget" numeric(12,2) NOT NULL CONSTRAINT "CHK_proposals_budget" CHECK ("requestedBudget" > 0),
      "durationMonths" smallint NOT NULL CONSTRAINT "CHK_proposals_duration" CHECK ("durationMonths" BETWEEN 1 AND 60),
      department varchar(120) NOT NULL,
      topic varchar(100),
      status proposal_status NOT NULL DEFAULT 'DRAFT',
      "decisionNote" text,
      "submittedById" uuid NOT NULL CONSTRAINT "FK_proposals_owner" REFERENCES users(id),
      "createdAt" timestamptz NOT NULL DEFAULT now(),
      "updatedAt" timestamptz NOT NULL DEFAULT now(),
      "submittedAt" timestamptz,
      "decidedAt" timestamptz
    )`);
    await db.query('CREATE INDEX "IDX_proposals_owner" ON proposals ("submittedById", "createdAt")');
    await db.query('CREATE INDEX "IDX_proposals_status" ON proposals (status, "createdAt")');
    await db.query(`CREATE TABLE reviews (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      "proposalId" uuid NOT NULL CONSTRAINT "FK_reviews_proposal" REFERENCES proposals(id) ON DELETE CASCADE,
      "reviewerId" uuid NOT NULL CONSTRAINT "FK_reviews_reviewer" REFERENCES users(id),
      "assignedById" uuid NOT NULL CONSTRAINT "FK_reviews_assigner" REFERENCES users(id),
      "dueDate" date NOT NULL,
      originality smallint CONSTRAINT "CHK_reviews_originality" CHECK (originality BETWEEN 1 AND 5),
      feasibility smallint CONSTRAINT "CHK_reviews_feasibility" CHECK (feasibility BETWEEN 1 AND 5),
      impact smallint CONSTRAINT "CHK_reviews_impact" CHECK (impact BETWEEN 1 AND 5),
      budget smallint CONSTRAINT "CHK_reviews_budget" CHECK (budget BETWEEN 1 AND 5),
      comments text,
      recommendation review_recommendation,
      "submittedAt" timestamptz,
      CONSTRAINT "UQ_reviews_proposal_reviewer" UNIQUE ("proposalId", "reviewerId")
    )`);
    await db.query('CREATE INDEX "IDX_reviews_reviewer" ON reviews ("reviewerId", "dueDate")');
    await db.query(`CREATE TABLE notifications (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      "userId" uuid NOT NULL CONSTRAINT "FK_notifications_user" REFERENCES users(id) ON DELETE CASCADE,
      type varchar(60) NOT NULL,
      title varchar(180) NOT NULL,
      message text NOT NULL,
      link varchar(300) NOT NULL,
      "readAt" timestamptz,
      "createdAt" timestamptz NOT NULL DEFAULT now()
    )`);
    await db.query('CREATE INDEX "IDX_notifications_user_date" ON notifications ("userId", "createdAt")');
    await db.query('CREATE INDEX "IDX_notifications_unread" ON notifications ("userId") WHERE "readAt" IS NULL');
  }

  async down(db: QueryRunner): Promise<void> {
    await db.query('DROP TABLE notifications, reviews, proposals');
    await db.query('DROP TYPE review_recommendation, proposal_status');
    await db.query(`ALTER TABLE users DROP COLUMN "researchInterests", DROP COLUMN orcid,
      DROP COLUMN bio, DROP COLUMN department, DROP COLUMN title`);
  }
}
