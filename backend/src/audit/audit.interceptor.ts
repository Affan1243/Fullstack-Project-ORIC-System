import { CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { from, lastValueFrom } from 'rxjs';
import { DataSource } from 'typeorm';
import { AuthRequest } from '../auth/auth-request';
import { AuditAction } from './audit-actions';
import { AuditService } from './audit.service';
import { AUDIT } from './audit.decorator';

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  private readonly logger = new Logger(AuditInterceptor.name);

  constructor(
    private readonly reflector: Reflector,
    private readonly audit: AuditService,
    private readonly db: DataSource,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler) {
    const details = this.reflector.get<{ action: AuditAction; entityType: string }>(AUDIT, context.getHandler());
    if (!details) return next.handle();
    const request = context.switchToHttp().getRequest<AuthRequest>();

    return from(this.db.transaction(async (manager) => {
      request.auditManager = manager;
      const result = await lastValueFrom(next.handle());
      const actorId = request.auditActorId ?? request.user?.id;
      if (actorId) {
        await this.audit.record(manager, {
          ...details,
          userId: actorId,
          entityId: request.auditEntityId ?? (details.entityType === 'User' ? actorId : null),
          ip: request.ip ?? null,
          metadata: { method: request.method, path: request.path, ...request.auditMetadata },
        });
      }
      return result;
    }).then(async (result) => {
      await request.afterAuditCommit?.().catch(() => this.logger.warn('Could not clean up a replaced or removed file'));
      return result;
    }, async (error: unknown) => {
      await request.onAuditRollback?.().catch(() => undefined);
      request.res?.removeHeader('Set-Cookie');
      throw error;
    }));
  }
}
