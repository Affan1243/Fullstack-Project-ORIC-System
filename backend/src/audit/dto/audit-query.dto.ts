import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsISO8601, IsOptional, IsUUID, Matches } from 'class-validator';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { AuditAction } from '../audit-actions';

const timestamp = /^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/;

export class AuditQueryDto extends PaginationDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  userId?: string;

  @ApiPropertyOptional({ enum: AuditAction })
  @IsOptional()
  @IsEnum(AuditAction)
  action?: AuditAction;

  @ApiPropertyOptional({ format: 'date-time', description: 'Inclusive start with time zone' })
  @IsOptional()
  @IsISO8601({ strict: true, strictSeparator: true })
  @Matches(timestamp, { message: 'from must include a time zone' })
  from?: string;

  @ApiPropertyOptional({ format: 'date-time', description: 'Inclusive end with time zone' })
  @IsOptional()
  @IsISO8601({ strict: true, strictSeparator: true })
  @Matches(timestamp, { message: 'to must include a time zone' })
  to?: string;
}
