import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, Matches } from 'class-validator';
import { MilestoneStatus } from '../entities/milestone.entity';
import { text } from './text.decorator';
import { date } from './date.decorator';
import { optional } from './optional.decorator';

export class CreateMilestoneDto {
  @text(180)
  @Matches(/\p{L}/u, { message: 'Title must contain letters, not only numbers or symbols' })
  title!: string;

  @text(3000)
  @Matches(/\p{L}/u, { message: 'Description must contain letters, not only numbers or symbols' })
  description!: string;
  @date() dueDate!: string;
  @ApiPropertyOptional({ enum: MilestoneStatus, default: MilestoneStatus.PENDING })
  @optional() @IsEnum(MilestoneStatus) status?: MilestoneStatus;
}
