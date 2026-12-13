import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Recommendation } from '../entities/review.entity';
import { PersonDto } from './person.dto';

export class ReviewDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'uuid' }) proposalId!: string;
  @ApiProperty({ format: 'uuid' }) reviewerId!: string;
  @ApiProperty({ format: 'uuid' }) assignedById!: string;
  @ApiProperty({ format: 'date' }) dueDate!: string;
  @ApiProperty({ type: Number, nullable: true }) originality!: number | null;
  @ApiProperty({ type: Number, nullable: true }) feasibility!: number | null;
  @ApiProperty({ type: Number, nullable: true }) impact!: number | null;
  @ApiProperty({ type: Number, nullable: true }) budget!: number | null;
  @ApiProperty({ type: String, nullable: true }) comments!: string | null;
  @ApiProperty({ enum: Recommendation, nullable: true }) recommendation!: Recommendation | null;
  @ApiProperty({ type: String, format: 'date-time', nullable: true }) submittedAt!: Date | null;
  @ApiPropertyOptional({ type: PersonDto }) reviewer?: PersonDto;
}
