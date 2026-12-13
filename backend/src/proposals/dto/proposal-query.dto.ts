import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum, IsIn, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { ProposalStatus } from '../entities/proposal.entity';
import { trim } from './trim';

export class ProposalQueryDto extends PaginationDto {
  @ApiPropertyOptional()
  @Transform(trim) @IsOptional() @IsString() @MaxLength(180) @Matches(/^[^\u0000]*$/)
  search?: string;

  @ApiPropertyOptional({ enum: ProposalStatus })
  @IsOptional() @IsEnum(ProposalStatus)
  status?: ProposalStatus;

  @ApiPropertyOptional()
  @Transform(trim) @IsOptional() @IsString() @MaxLength(120) @Matches(/^[^\u0000]*$/)
  department?: string;

  @ApiPropertyOptional({ enum: ['createdAt', 'updatedAt', 'title', 'requestedBudget'], default: 'updatedAt' })
  @IsIn(['createdAt', 'updatedAt', 'title', 'requestedBudget'])
  sortBy: 'createdAt' | 'updatedAt' | 'title' | 'requestedBudget' = 'updatedAt';

  @ApiPropertyOptional({ enum: ['ASC', 'DESC'], default: 'DESC' })
  @IsIn(['ASC', 'DESC'])
  sortOrder: 'ASC' | 'DESC' = 'DESC';
}
