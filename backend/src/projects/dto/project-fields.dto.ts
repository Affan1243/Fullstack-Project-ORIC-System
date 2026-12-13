import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { ProjectStatus } from '../entities/project.entity';
import { text } from './text.decorator';
import { date } from './date.decorator';

export class ProjectFieldsDto {
  @text(180) title!: string;
  @text(6000) summary!: string;
  @ApiProperty({ enum: ProjectStatus }) @IsEnum(ProjectStatus) status!: ProjectStatus;
  @date() startDate!: string;
  @date() endDate!: string;
}
