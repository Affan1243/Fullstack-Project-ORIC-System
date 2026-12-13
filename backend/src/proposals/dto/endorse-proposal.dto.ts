import { PartialType } from '@nestjs/swagger';
import { ReturnProposalDto } from './return-proposal.dto';

export class EndorseProposalDto extends PartialType(ReturnProposalDto, { skipNullProperties: false }) {}
