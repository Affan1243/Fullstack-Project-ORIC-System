import { ApiProperty } from '@nestjs/swagger';
import { UploadVersionDto } from './upload-version.dto';

export class VersionUploadBody extends UploadVersionDto {
  @ApiProperty({ type: 'string', format: 'binary' }) file!: string;
}
