import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { ArrayMaxSize, ArrayUnique, IsArray, IsEnum, IsIn, IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, MinLength, ValidateIf } from 'class-validator';
import { Topic, topicNames } from '../../ai/ai.constants';
import { PublicationStatus, PublicationType } from '../entities/publication.entity';
import { text } from './text.decorator';
import { trim } from './trim';

export class CreatePublicationDto {
  @Matches(/\p{L}/u, { message: 'Title must contain letters, not only numbers or symbols' })
  @text(180) title!: string;

  @Matches(/\p{L}/u, { message: 'Abstract must contain letters, not only numbers or symbols' })
  @text(6000) abstract!: string;

  @ApiProperty({ enum: PublicationType }) @IsEnum(PublicationType) type!: PublicationType;

  @Matches(/\p{L}/u, { message: 'Venue must contain letters, not only numbers or symbols' })
  @text(180) venue!: string;

  @ApiProperty({ minimum: 1000, maximum: 9999 }) @IsInt() @Min(1000) @Max(9999) year!: number;
  @ApiPropertyOptional({ nullable: true, maxLength: 255 })
  @Transform(({ value }) => typeof value === 'string' ? value.trim().toLowerCase() || null : value)
  @IsOptional() @Matches(/^10\.\d{4,9}\/[^\s\p{Cc}]+$/iu) @MaxLength(255)
  doi?: string | null;
  @ApiProperty({ enum: PublicationStatus }) @IsEnum(PublicationStatus) status!: PublicationStatus;
  @ApiPropertyOptional({ minimum: 0, default: 0 })
  @ValidateIf((_, value) => value !== undefined) @IsInt() @Min(0) @Max(2147483647)
  citationCount?: number;
  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional() @IsUUID('4') projectId?: string | null;
  @ApiPropertyOptional({ enum: topicNames, nullable: true })
  @IsOptional() @IsIn(topicNames) topic?: Topic | null;
  @ApiPropertyOptional({ type: [String], maxItems: 30 })
  @ValidateIf((_, value) => value !== undefined)
  @Transform(({ value }) => Array.isArray(value) ? value.map((item) => trim({ value: item })) : value)
  @IsArray() @ArrayMaxSize(30) @ArrayUnique() @IsString({ each: true }) @MinLength(1, { each: true })
  @MaxLength(80, { each: true }) @Matches(/^[^\u0000]*$/, { each: true })
  @Matches(/\p{L}/u, { each: true, message: 'Each CoAuthor must contain a letter' })
  coAuthors?: string[];
  @ApiPropertyOptional({ type: [String], maxItems: 30 })
  @ValidateIf((_, value) => value !== undefined)
  @Transform(({ value }) => Array.isArray(value) ? value.map((id: unknown) => typeof id === 'string' ? id.toLowerCase() : id) : value)
  @IsArray() @ArrayMaxSize(30) @ArrayUnique() @IsUUID('4', { each: true })
  authorIds?: string[];
}
