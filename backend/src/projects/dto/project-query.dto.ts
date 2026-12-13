import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum, IsIn, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { ProjectStatus } from '../entities/project.entity';
import { trim } from './trim';

export class ProjectQueryDto extends PaginationDto {
  @ApiPropertyOptional({ maxLength: 180 })
  @IsOptional() @Transform(trim) @IsString() @MaxLength(180) @Matches(/^[^\u0000]*$/)
  search?: string;

  @ApiPropertyOptional({ enum: ProjectStatus }) @IsOptional() @IsEnum(ProjectStatus) status?: ProjectStatus;

  @ApiPropertyOptional({ enum: ['updatedAt', 'startDate', 'endDate', 'title'], default: 'updatedAt' })
  @IsIn(['updatedAt', 'startDate', 'endDate', 'title'])
  sortBy: 'updatedAt' | 'startDate' | 'endDate' | 'title' = 'updatedAt';

  @ApiPropertyOptional({ enum: ['ASC', 'DESC'], default: 'DESC' })
  @IsIn(['ASC', 'DESC']) sortOrder: 'ASC' | 'DESC' = 'DESC';
}
