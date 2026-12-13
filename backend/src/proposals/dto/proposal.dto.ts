import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ProposalStatus } from '../entities/proposal.entity';
import { CreateProposalDto } from './create-proposal.dto';
import { PersonDto } from './person.dto';
import { ReviewDto } from './review.dto';

export class ProposalDto extends CreateProposalDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() hasPdf!: boolean;
  @ApiProperty({ type: String, nullable: true }) pdfName!: string | null;
  @ApiProperty({ type: Number, nullable: true, description: 'File size in bytes' }) pdfSize!: number | null;
  @ApiProperty({ enum: ProposalStatus }) status!: ProposalStatus;
  @ApiProperty({ type: String, nullable: true }) decisionNote!: string | null;
  @ApiProperty({ format: 'uuid' }) submittedById!: string;
  @ApiPropertyOptional({ type: PersonDto }) submittedBy?: PersonDto;
  @ApiPropertyOptional({ type: PersonDto, nullable: true }) supervisor?: PersonDto | null;
  @ApiProperty({ type: String, format: 'date-time', nullable: true }) endorsedAt!: Date | null;
  @ApiProperty({ type: String, nullable: true }) endorsementNote!: string | null;
  @ApiProperty({ type: String, format: 'date-time' }) createdAt!: Date;
  @ApiProperty({ type: String, format: 'date-time' }) updatedAt!: Date;
  @ApiProperty({ type: String, format: 'date-time', nullable: true }) submittedAt!: Date | null;
  @ApiProperty({ type: String, format: 'date-time', nullable: true }) decidedAt!: Date | null;
  @ApiPropertyOptional({ type: [ReviewDto] }) reviews?: ReviewDto[];
}
