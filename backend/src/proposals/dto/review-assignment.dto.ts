import { ApiProperty } from '@nestjs/swagger';
import { ReviewDto } from './review.dto';
import { ProposalDto } from './proposal.dto';

export class ReviewAssignmentDto extends ReviewDto {
  @ApiProperty({ type: ProposalDto }) proposal!: ProposalDto;
}
