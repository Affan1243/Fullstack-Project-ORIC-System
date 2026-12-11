import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, Matches, MaxLength, MinLength, ValidateIf } from 'class-validator';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { Role } from '../entities/user.entity';
import { trim } from './trim';

export class UserLookupDto extends PaginationDto {
  @ApiPropertyOptional({ maxLength: 120, description: 'Required when no role is selected' })
  @ValidateIf((query, value) => !query.role || value !== undefined)
  @Transform(trim) @IsString() @MinLength(1) @MaxLength(120) @Matches(/^[^\u0000]*$/)
  search?: string;

  @ApiPropertyOptional({ enum: [Role.SUPERVISOR] })
  @IsOptional() @IsIn([Role.SUPERVISOR])
  role?: Role.SUPERVISOR;
}
