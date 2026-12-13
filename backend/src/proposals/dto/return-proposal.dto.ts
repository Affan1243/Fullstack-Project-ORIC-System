import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { trim } from './trim';

export class ReturnProposalDto {
  @ApiProperty({ maxLength: 3000 })
  @Transform(trim) @IsString() @MinLength(1) @MaxLength(3000) @Matches(/^[^\u0000]*$/)
  @Matches(/^[\p{L}\p{M}][\p{L}\p{M}' .,&()-]*$/u, {
  message: 'Note can only contain letters, spaces and . , & ( ) - characters',
  })
  note!: string;
}
