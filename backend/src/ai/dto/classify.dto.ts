import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

const trim = ({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value;

export class ClassifyDto {
  @ApiProperty({ maxLength: 180 }) @Transform(trim) @IsString() @MinLength(1) @MaxLength(180) title!: string;
  @ApiPropertyOptional({ maxLength: 6000 }) @IsOptional() @Transform(trim) @IsString() @MinLength(1) @MaxLength(6000) abstract?: string;
  @ApiPropertyOptional({ type: [String], maxItems: 12 })
  @IsOptional() @IsArray() @ArrayMaxSize(12) @IsString({ each: true }) @MaxLength(60, { each: true })
  keywords?: string[];
}
