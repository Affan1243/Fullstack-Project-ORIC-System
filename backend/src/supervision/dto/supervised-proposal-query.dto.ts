import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { ProposalStatus } from '../../proposals/entities/proposal.entity';

export class SupervisedProposalQueryDto extends PaginationDto {
  @ApiPropertyOptional({ enum: ProposalStatus })
  @IsOptional() @IsEnum(ProposalStatus)
  status?: ProposalStatus;
}
