import { ApiProperty } from '@nestjs/swagger';
import { PaginationMetaDto } from '../../common/dto/pagination-meta.dto';
import { ProposalDto } from './proposal.dto';

export class ProposalPageDto {
  @ApiProperty({ type: [ProposalDto] }) data!: ProposalDto[];
  @ApiProperty({ type: PaginationMetaDto }) meta!: PaginationMetaDto;
}
