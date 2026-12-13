import { ApiProperty } from '@nestjs/swagger';
import { AuditAction } from '../audit-actions';
import { AuditActorDto } from './audit-actor.dto';

export class AuditEntryDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ type: String, format: 'uuid', nullable: true }) userId!: string | null;
  @ApiProperty({ type: AuditActorDto, nullable: true }) user!: AuditActorDto | null;
  @ApiProperty({ enum: AuditAction }) action!: AuditAction;
  @ApiProperty() entityType!: string;
  @ApiProperty({ type: String, format: 'uuid', nullable: true }) entityId!: string | null;
  @ApiProperty({ type: 'object', additionalProperties: true }) metadata!: Record<string, unknown>;
  @ApiProperty({ type: String, nullable: true }) ip!: string | null;
  @ApiProperty({ type: String, format: 'date-time' }) createdAt!: Date;
}
