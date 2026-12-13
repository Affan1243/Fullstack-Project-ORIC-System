import { ApiProperty } from '@nestjs/swagger';
import { PaginationMetaDto } from '../../common/dto/pagination-meta.dto';
import { ReviewAssignmentDto } from './review-assignment.dto';

export class ReviewQueueDto {
  @ApiProperty({ type: [ReviewAssignmentDto] }) data!: ReviewAssignmentDto[];
  @ApiProperty({ type: PaginationMetaDto }) meta!: PaginationMetaDto;
}
