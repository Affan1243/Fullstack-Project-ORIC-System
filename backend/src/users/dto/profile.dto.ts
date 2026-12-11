import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { ArrayMaxSize, ArrayUnique, IsArray, IsOptional, IsString, Matches, MaxLength, MinLength, ValidateIf } from 'class-validator';
import { trim } from './trim';

export class ProfileDto {
  @ApiPropertyOptional({ maxLength: 100, nullable: true })
  @IsOptional() @Transform(trim) @IsString() @MaxLength(100) @Matches(/^[^\u0000]*$/)
  title?: string | null;

  @ApiPropertyOptional({ maxLength: 120, nullable: true })
  @IsOptional() @Transform(trim) @IsString() @MaxLength(120) @Matches(/^[^\u0000]*$/)
  department?: string | null;

  @ApiPropertyOptional({ maxLength: 2500, nullable: true })
  @IsOptional() @Transform(trim) @IsString() @MaxLength(2500) @Matches(/^[^\u0000]*$/)
  bio?: string | null;

  @ApiPropertyOptional({ example: '0000-0002-1825-0097', nullable: true })
  @IsOptional() @Transform(trim) @IsString() @Matches(/^(?:\d{4}-\d{4}-\d{4}-\d{3}[\dX])?$/)
  orcid?: string | null;

  @ApiPropertyOptional({ type: [String], maxItems: 12 })
  @ValidateIf((_, value) => value !== undefined)
  @Transform(({ value }) => Array.isArray(value) ? value.map((item) => trim({ value: item })) : value)
  @IsArray() @ArrayMaxSize(12) @ArrayUnique()
  @IsString({ each: true }) @MinLength(1, { each: true }) @MaxLength(60, { each: true })
  @Matches(/^[^\u0000]*$/, { each: true })
  researchInterests?: string[];
}
