import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { ArrayMaxSize, ArrayUnique, IsArray, IsIn, IsInt, IsNumber, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';
import { Topic, topicNames } from '../../ai/ai.constants';
import { trim } from './trim';

export class CreateProposalDto {
  @ApiProperty({ maxLength: 180 })
  @Transform(trim) @IsString() @MinLength(1) @MaxLength(180) @Matches(/^[^\u0000]*$/)
  @Matches(/\p{L}/u, { message: 'Title must contain letters, not only numbers or symbols' })
  title!: string;

  @ApiPropertyOptional({ type: String, maxLength: 6000, nullable: true })
  @IsOptional() @Transform(trim) @IsString() @MinLength(1) @MaxLength(6000) @Matches(/^[^\u0000]*$/)
  @Matches(/\p{L}/u, { message: 'Abstract must contain letters, not only numbers or symbols' })
  abstract?: string | null;

  @ApiPropertyOptional({ type: String, maxLength: 6000, nullable: true })
  @IsOptional() @Transform(trim) @IsString() @MinLength(1) @MaxLength(6000) @Matches(/^[^\u0000]*$/)
  @Matches(/\p{L}/u, { message: 'Objectives must contain letters, not only numbers or symbols' })
  objectives?: string | null;

  @ApiPropertyOptional({ type: String, maxLength: 6000, nullable: true })
  @IsOptional() @Transform(trim) @IsString() @MinLength(1) @MaxLength(6000) @Matches(/^[^\u0000]*$/)
  @Matches(/\p{L}/u, { message: 'Methodology must contain letters, not only numbers or symbols' })
  methodology?: string | null;

  @ApiProperty({ type: [String], maxItems: 12 })
  @Transform(({ value }) => Array.isArray(value) ? value.map((item) => trim({ value: item })) : value)
  @IsArray() @ArrayMaxSize(12) @ArrayUnique()
  @IsString({ each: true }) @MinLength(1, { each: true }) @MaxLength(60, { each: true })
  @Matches(/^[^\u0000]*$/, { each: true })
  keywords!: string[];

  @ApiProperty({ minimum: 0.01, maximum: 9999999999.99 })
  @IsNumber({ maxDecimalPlaces: 2 }) @Min(0.01) @Max(9999999999.99)
  requestedBudget!: number;

  @ApiProperty({ minimum: 1, maximum: 60 })
  @IsInt() @Min(1) @Max(60)
  durationMonths!: number;

  @ApiProperty({ maxLength: 120 })
  @Transform(trim) @IsString() @MinLength(1) @MaxLength(120) 
  @Matches(/^[\p{L}\p{M}][\p{L}\p{M}' .,&()-]*$/u, {
  message: 'Department can only contain letters, spaces and . , & ( ) - characters',
})
  department!: string;

  @ApiPropertyOptional({ enum: topicNames, nullable: true })
  @IsOptional() @IsIn(topicNames)
  topic?: Topic | null;

  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  @IsOptional() @IsUUID('4')
  supervisorId?: string | null;
}
