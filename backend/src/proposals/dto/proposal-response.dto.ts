import { ApiProperty } from '@nestjs/swagger';
import { ProposalDto } from './proposal.dto';

export class ProposalResponseDto {
  @ApiProperty({ type: ProposalDto }) data!: ProposalDto;
}
