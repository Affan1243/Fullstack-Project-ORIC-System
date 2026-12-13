import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsIn, IsOptional, Matches } from 'class-validator';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { TaskPriority, TaskStatus } from '../entities/task.entity';

export class TaskQueryDto extends PaginationDto {
  @ApiPropertyOptional({ enum: TaskStatus }) @IsOptional() @IsEnum(TaskStatus) status?: TaskStatus;
  @ApiPropertyOptional({ enum: TaskPriority }) @IsOptional() @IsEnum(TaskPriority) priority?: TaskPriority;
  @ApiPropertyOptional({ description: 'Use me or an assignee UUID' })
  @IsOptional() @Matches(/^(?:me|[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12})$/i)
  assignee?: string;
  @ApiPropertyOptional({ enum: ['true', 'false'] }) @IsOptional() @IsIn(['true', 'false'])
  overdue?: 'true' | 'false';
  @ApiPropertyOptional({ enum: ['dueDate', 'priority', 'createdAt', 'title'], default: 'dueDate' })
  @IsIn(['dueDate', 'priority', 'createdAt', 'title'])
  sortBy: 'dueDate' | 'priority' | 'createdAt' | 'title' = 'dueDate';
  @ApiPropertyOptional({ enum: ['ASC', 'DESC'], default: 'ASC' })
  @IsIn(['ASC', 'DESC']) sortOrder: 'ASC' | 'DESC' = 'ASC';
}
