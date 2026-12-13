import { ApiProperty } from '@nestjs/swagger';
import { ProjectStatus } from '../../projects/entities/project.entity';

export class SupervisedProjectDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() title!: string;
  @ApiProperty({ enum: ProjectStatus }) status!: ProjectStatus;
  @ApiProperty({ minimum: 0, maximum: 100 }) progressPercent!: number;
  @ApiProperty({ minimum: 0 }) overdueTasks!: number;
  @ApiProperty({
    type: 'array',
    items: { type: 'object', required: ['currency', 'granted', 'spent'],
      properties: { currency: { type: 'string' }, granted: { type: 'number' }, spent: { type: 'number' } } },
  })
  funding!: { currency: string; granted: number; spent: number }[];
}
