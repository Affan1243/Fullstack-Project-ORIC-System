import { ApiProperty } from '@nestjs/swagger';
import { ReviewDto } from './review.dto';

export class ReviewResponseDto {
  @ApiProperty({ type: ReviewDto }) data!: ReviewDto;
}
