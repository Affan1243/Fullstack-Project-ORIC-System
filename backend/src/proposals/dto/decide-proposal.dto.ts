import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { ProposalStatus } from '../entities/proposal.entity';
import { trim } from './trim';

export const decisions = [ProposalStatus.APPROVED, ProposalStatus.REJECTED, ProposalStatus.REVISION_REQUESTED] as const;

export class DecideProposalDto {
  @ApiProperty({ enum: decisions })
  @IsIn(decisions)
  status!: typeof decisions[number];

  @ApiProperty({ maxLength: 3000 })
  @Transform(trim) @IsString() @MinLength(1) @MaxLength(3000) @Matches(/^[^\u0000]*$/)
  decisionNote!: string;
}
