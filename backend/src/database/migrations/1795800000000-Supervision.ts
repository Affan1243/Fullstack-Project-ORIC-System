import { MigrationInterface, QueryRunner } from 'typeorm';

export class Supervision1795800000000 implements MigrationInterface {
  async up(db: QueryRunner) {
    await db.query(`ALTER TABLE proposals
      ADD COLUMN "supervisorId" uuid CONSTRAINT "FK_proposals_supervisor" REFERENCES users(id) ON DELETE SET NULL,
      ADD COLUMN "endorsedAt" timestamptz,
      ADD COLUMN "endorsementNote" text`);
    await db.query(`ALTER TABLE projects
      ADD COLUMN "supervisorId" uuid CONSTRAINT "FK_projects_supervisor" REFERENCES users(id) ON DELETE SET NULL`);
    await db.query('CREATE INDEX "IDX_proposals_supervisor_status" ON proposals ("supervisorId", status)');
    await db.query('CREATE INDEX "IDX_projects_supervisor" ON projects ("supervisorId")');
    // Preserve the workflow of submissions accepted before endorsement was required.
    await db.query('UPDATE proposals SET "endorsedAt" = "submittedAt" WHERE "submittedAt" IS NOT NULL');
  }

  async down(db: QueryRunner) {
    await db.query('ALTER TABLE projects DROP COLUMN "supervisorId"');
    await db.query('ALTER TABLE proposals DROP COLUMN "endorsementNote", DROP COLUMN "endorsedAt", DROP COLUMN "supervisorId"');
  }
}
