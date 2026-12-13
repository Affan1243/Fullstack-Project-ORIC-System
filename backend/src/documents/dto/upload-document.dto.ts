import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { UploadVersionDto } from './upload-version.dto';
import { trim } from './trim';

export class UploadDocumentDto extends UploadVersionDto {
  @ApiProperty({ maxLength: 180 })
  @Transform(trim) @IsString() @MinLength(1) @MaxLength(180) @Matches(/^[^\u0000]*$/)
  @Matches(/\p{L}/u, { message: 'Title must contain letters, not only numbers or symbols' })
  title!: string;

  @ApiProperty({ maxLength: 80 })
  @Transform(trim) @IsString() @MinLength(1) @MaxLength(80) @Matches(/^[^\u0000]*$/)
  @Matches(/^[\p{L}\p{M}][\p{L}\p{M}' .,&()/-]*$/u, {
  message: 'Category can only contain letters, spaces and . , & ( ) / - characters',
})
  category!: string;
}
