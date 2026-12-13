import { ApiProperty } from '@nestjs/swagger';

export class ProposalPdfUploadDto {
  @ApiProperty({ type: 'string', format: 'binary', description: 'PDF up to 10 MB' }) file!: unknown;
}
