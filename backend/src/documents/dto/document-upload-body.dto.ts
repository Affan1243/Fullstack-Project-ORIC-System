import { ApiProperty } from '@nestjs/swagger';
import { UploadDocumentDto } from './upload-document.dto';

export class DocumentUploadBody extends UploadDocumentDto {
  @ApiProperty({ type: 'string', format: 'binary' }) file!: string;
}
