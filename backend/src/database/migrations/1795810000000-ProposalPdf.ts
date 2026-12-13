import { MigrationInterface, QueryRunner } from 'typeorm';

export class ProposalPdf1795810000000 implements MigrationInterface {
  async up(db: QueryRunner) {
    await db.query(`ALTER TABLE proposals
      ALTER COLUMN abstract DROP NOT NULL,
      ALTER COLUMN objectives DROP NOT NULL,
      ALTER COLUMN methodology DROP NOT NULL,
      ADD COLUMN "pdfOriginalName" varchar(255),
      ADD COLUMN "pdfStoredName" varchar(100),
      ADD COLUMN "pdfSize" integer,
      ADD CONSTRAINT "CHK_proposals_content" CHECK (status IN ('DRAFT', 'REVISION_REQUESTED') OR
        (abstract IS NOT NULL AND objectives IS NOT NULL AND methodology IS NOT NULL) OR "pdfStoredName" IS NOT NULL)`);
  }

  async down(db: QueryRunner) {
    await db.query(`UPDATE proposals SET abstract = COALESCE(abstract, ''),
      objectives = COALESCE(objectives, ''), methodology = COALESCE(methodology, '')
      WHERE abstract IS NULL OR objectives IS NULL OR methodology IS NULL`);
    await db.query(`ALTER TABLE proposals
      DROP CONSTRAINT "CHK_proposals_content",
      ALTER COLUMN abstract SET NOT NULL,
      ALTER COLUMN objectives SET NOT NULL,
      ALTER COLUMN methodology SET NOT NULL,
      DROP COLUMN "pdfOriginalName", DROP COLUMN "pdfStoredName", DROP COLUMN "pdfSize"`);
  }
}
