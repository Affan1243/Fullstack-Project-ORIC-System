import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum, IsOptional, IsUUID, Matches } from 'class-validator';
import { TaskPriority, TaskStatus } from '../entities/task.entity';
import { text } from './text.decorator';
import { date } from './date.decorator';
import { optional } from './optional.decorator';

export class CreateTaskDto {
  @text(180) 
  @Matches(/\p{L}/u, { message: 'Title must contain letters, not only numbers or symbols' })
  title!: string;

  @text(3000)
  @Matches(/\p{L}/u, { message: 'Description must contain letters, not only numbers or symbols' })
  description!: string;
  @date() dueDate!: string;
  @ApiPropertyOptional({ enum: TaskPriority, default: TaskPriority.MEDIUM })
  @optional() @IsEnum(TaskPriority) priority?: TaskPriority;
  @ApiPropertyOptional({ enum: TaskStatus, default: TaskStatus.TODO })
  @optional() @IsEnum(TaskStatus) status?: TaskStatus;
  @ApiPropertyOptional({ nullable: true, format: 'uuid' })
  @IsOptional() @Transform(({ value }) => typeof value === 'string' ? value.toLowerCase() : value)
  @IsUUID('4') milestoneId?: string | null;
  @ApiPropertyOptional({ nullable: true, format: 'uuid' })
  @IsOptional() @Transform(({ value }) => typeof value === 'string' ? value.toLowerCase() : value)
  @IsUUID('4') assigneeId?: string | null;
}
