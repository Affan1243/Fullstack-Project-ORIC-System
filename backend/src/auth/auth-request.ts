import { Request } from 'express';
import { EntityManager } from 'typeorm';
import { User } from '../users/entities/user.entity';

export interface AuthRequest extends Request {
  user?: User;
  auditActorId?: string;
  auditEntityId?: string;
  auditMetadata?: Record<string, unknown>;
  auditManager?: EntityManager;
  onAuditRollback?: () => Promise<void>;
  afterAuditCommit?: () => Promise<void>;
}
