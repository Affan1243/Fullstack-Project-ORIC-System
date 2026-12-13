import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { trim } from './trim';

export class UploadVersionDto {
  @ApiPropertyOptional({ maxLength: 2000 })
  @IsOptional() @Transform(trim) @IsString() @MaxLength(2000) @Matches(/^[^\u0000]*$/)
  @Matches(/\p{L}/u, { message: 'Change Note must contain letters, not only numbers or symbols' })
  changeNote?: string;
}
