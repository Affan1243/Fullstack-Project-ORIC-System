import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum, IsInt, IsString, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';
import { Recommendation } from '../entities/review.entity';
import { trim } from './trim';

export class SubmitReviewDto {
  @ApiProperty({ minimum: 1, maximum: 5 }) @IsInt() @Min(1) @Max(5) originality!: number;
  @ApiProperty({ minimum: 1, maximum: 5 }) @IsInt() @Min(1) @Max(5) feasibility!: number;
  @ApiProperty({ minimum: 1, maximum: 5 }) @IsInt() @Min(1) @Max(5) impact!: number;
  @ApiProperty({ minimum: 1, maximum: 5 }) @IsInt() @Min(1) @Max(5) budget!: number;
  @ApiProperty({ enum: Recommendation }) @IsEnum(Recommendation) recommendation!: Recommendation;
  @ApiProperty({ maxLength: 4000 })
  @Transform(trim) @IsString() @MinLength(1) @MaxLength(4000) @Matches(/^[^\u0000]*$/)
  @Matches(/^[\p{L}\p{M}][\p{L}\p{M}' .,&()-]*$/u, {
  message: 'Comments can only contain letters, spaces and . , & ( ) - characters',
  })
  comments!: string;
}
