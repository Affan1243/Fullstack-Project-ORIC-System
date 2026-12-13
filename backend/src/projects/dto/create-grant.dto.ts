import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum, Matches } from 'class-validator';
import { GrantStatus } from '../entities/grant.entity';
import { text } from './text.decorator';
import { amount } from './amount.decorator';
import { optional } from './optional.decorator';
import { date } from './date.decorator';

export class CreateGrantDto {
  @text(160)
  @Matches(/\p{L}/u, { message: 'Funder name must contain letters, not only numbers or symbols' })
  funderName!: string;
  @amount() amount!: number;
  @ApiPropertyOptional({ default: 'USD', pattern: '^[A-Z]{3}$' })
  @optional() @Transform(({ value }) => typeof value === 'string' ? value.trim().toUpperCase() : value)
  @Matches(/^[A-Z]{3}$/) currency?: string;
  @date() awardedDate!: string;
  @ApiProperty({ enum: GrantStatus }) @IsEnum(GrantStatus) status!: GrantStatus;
}
