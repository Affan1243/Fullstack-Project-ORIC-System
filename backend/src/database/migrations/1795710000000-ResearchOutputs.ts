import { MigrationInterface, QueryRunner } from 'typeorm';

export class ResearchOutputs1795710000000 implements MigrationInterface {
  async up(db: QueryRunner): Promise<void> {
    await db.query(`CREATE TABLE documents (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      "projectId" uuid NOT NULL CONSTRAINT "FK_documents_project" REFERENCES projects(id) ON DELETE CASCADE,
      title varchar(180) NOT NULL,
      category varchar(80) NOT NULL,
      "currentVersion" integer NOT NULL DEFAULT 1 CONSTRAINT "CHK_documents_version" CHECK ("currentVersion" >= 1),
      "createdById" uuid NOT NULL CONSTRAINT "FK_documents_creator" REFERENCES users(id),
      "deletedAt" timestamptz
    )`);
    await db.query('CREATE INDEX "IDX_documents_project_title" ON documents ("projectId", title)');
    await db.query(`CREATE TABLE document_versions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      "documentId" uuid NOT NULL CONSTRAINT "FK_document_versions_document" REFERENCES documents(id) ON DELETE CASCADE,
      "versionNumber" integer NOT NULL CONSTRAINT "CHK_document_versions_number" CHECK ("versionNumber" >= 1),
      "originalName" varchar(255) NOT NULL,
      "storedName" varchar(36) NOT NULL CONSTRAINT "UQ_document_versions_stored_name" UNIQUE,
      "fileSize" integer NOT NULL CONSTRAINT "CHK_document_versions_size" CHECK ("fileSize" BETWEEN 1 AND 10485760),
      "mimeType" varchar(150) NOT NULL,
      "changeNote" text,
      "uploadedById" uuid NOT NULL CONSTRAINT "FK_document_versions_uploader" REFERENCES users(id),
      "createdAt" timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT "UQ_document_versions_number" UNIQUE ("documentId", "versionNumber")
    )`);
    await db.query("CREATE TYPE publication_type AS ENUM ('JOURNAL', 'CONFERENCE', 'PREPRINT')");
    await db.query("CREATE TYPE publication_status AS ENUM ('SUBMITTED', 'ACCEPTED', 'PUBLISHED')");
    await db.query(`CREATE TABLE publications (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      title varchar(180) NOT NULL,
      abstract text NOT NULL,
      type publication_type NOT NULL,
      venue varchar(180) NOT NULL,
      year smallint NOT NULL CONSTRAINT "CHK_publications_year" CHECK (year BETWEEN 1000 AND 9999),
      doi varchar(255) CONSTRAINT "UQ_publications_doi" UNIQUE
        CONSTRAINT "CHK_publications_doi_normalized" CHECK (doi = lower(btrim(doi))),
      status publication_status NOT NULL,
      "citationCount" integer NOT NULL DEFAULT 0 CONSTRAINT "CHK_publications_citations" CHECK ("citationCount" >= 0),
      "projectId" uuid CONSTRAINT "FK_publications_project" REFERENCES projects(id) ON DELETE SET NULL,
      topic varchar(100),
      "coAuthors" text[] NOT NULL DEFAULT '{}',
      "createdById" uuid NOT NULL CONSTRAINT "FK_publications_creator" REFERENCES users(id)
    )`);
    await db.query('CREATE INDEX "IDX_publications_year" ON publications (year)');
    await db.query('CREATE INDEX "IDX_publications_project" ON publications ("projectId")');
    await db.query('CREATE INDEX "IDX_publications_topic" ON publications (topic)');
    await db.query(`CREATE TABLE publication_authors (
      "publicationId" uuid NOT NULL CONSTRAINT "FK_publication_authors_publication" REFERENCES publications(id) ON DELETE CASCADE ON UPDATE CASCADE,
      "userId" uuid NOT NULL CONSTRAINT "FK_publication_authors_user" REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
      PRIMARY KEY ("publicationId", "userId")
    )`);
    await db.query('CREATE INDEX "IDX_7c96d5d20d1e0f0cc6e7769776" ON publication_authors ("publicationId")');
    await db.query('CREATE INDEX "IDX_65d7da515bee9ede03896e9325" ON publication_authors ("userId")');
  }

  async down(db: QueryRunner): Promise<void> {
    await db.query('DROP TABLE publication_authors, publications, document_versions, documents');
    await db.query('DROP TYPE publication_status, publication_type');
  }
}
