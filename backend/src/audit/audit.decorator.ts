import { SetMetadata } from '@nestjs/common';
import { AuditAction } from './audit-actions';

export const AUDIT = 'audit.action';

export const Audit = (action: AuditAction, entityType: string) => SetMetadata(AUDIT, { action, entityType });
