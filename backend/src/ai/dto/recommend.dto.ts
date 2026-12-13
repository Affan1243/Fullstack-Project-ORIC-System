import { ApiProperty, ApiPropertyOptional, OmitType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { Topic, topicNames } from '../ai.constants';
import { ClassifyDto } from './classify.dto';

export class RecommendDto extends OmitType(ClassifyDto, ['abstract'] as const) {
  @ApiProperty({ maxLength: 6000 })
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString() @MinLength(1) @MaxLength(6000) abstract!: string;

  @ApiPropertyOptional({ enum: topicNames })
  @IsOptional() @IsIn(topicNames)
  topic?: Topic;
}
