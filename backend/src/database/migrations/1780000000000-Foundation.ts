import { MigrationInterface, QueryRunner } from 'typeorm';

export class Foundation1780000000000 implements MigrationInterface {
  async up(db: QueryRunner): Promise<void> {
    await db.query(`CREATE TYPE user_role AS ENUM ('ADMIN', 'SUPERVISOR', 'RESEARCHER', 'REVIEWER')`);
    await db.query(`CREATE TABLE users (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      email varchar(254) NOT NULL CONSTRAINT "UQ_users_email" UNIQUE,
      "passwordHash" varchar(60) NOT NULL,
      "firstName" varchar(60) NOT NULL,
      "lastName" varchar(60) NOT NULL,
      role user_role NOT NULL DEFAULT 'RESEARCHER',
      "isActive" boolean NOT NULL DEFAULT true,
      "createdAt" timestamptz NOT NULL DEFAULT now(),
      "updatedAt" timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT "CHK_users_email_normalized" CHECK (email = lower(btrim(email)))
    )`);
    await db.query(`CREATE TABLE refresh_tokens (
      id uuid PRIMARY KEY,
      "userId" uuid NOT NULL CONSTRAINT "FK_refresh_tokens_user" REFERENCES users(id) ON DELETE CASCADE,
      "tokenHash" varchar(60) NOT NULL,
      "expiresAt" timestamptz NOT NULL,
      "createdAt" timestamptz NOT NULL DEFAULT now()
    )`);
    await db.query(`CREATE INDEX "IDX_refresh_tokens_user" ON refresh_tokens ("userId")`);
    await db.query(`CREATE INDEX "IDX_refresh_tokens_expiry" ON refresh_tokens ("expiresAt")`);
    await db.query(`CREATE TABLE audit_logs (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      "userId" uuid CONSTRAINT "FK_audit_logs_user" REFERENCES users(id) ON DELETE SET NULL,
      action varchar(60) NOT NULL,
      "entityType" varchar(60) NOT NULL,
      "entityId" uuid,
      metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
      ip inet,
      "createdAt" timestamptz NOT NULL DEFAULT now()
    )`);
    await db.query(`CREATE INDEX "IDX_audit_logs_date" ON audit_logs ("createdAt")`);
    await db.query(`CREATE INDEX "IDX_audit_logs_user_date" ON audit_logs ("userId", "createdAt")`);
    await db.query(`CREATE INDEX "IDX_audit_logs_action_date" ON audit_logs (action, "createdAt")`);
  }

  async down(db: QueryRunner): Promise<void> {
    await db.query('DROP TABLE audit_logs');
    await db.query('DROP TABLE refresh_tokens');
    await db.query('DROP TABLE users');
    await db.query('DROP TYPE user_role');
  }
}
