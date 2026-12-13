import { Controller, Delete, Get, HttpCode, NotFoundException, Param, ParseUUIDPipe, Post, Req, Res, UploadedFile, UseInterceptors } from '@nestjs/common';
import { ApiBadRequestResponse, ApiBearerAuth, ApiBody, ApiConflictResponse, ApiConsumes, ApiCreatedResponse, ApiForbiddenResponse, ApiNoContentResponse, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiPayloadTooLargeResponse, ApiProduces, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { Response } from 'express';
import { AuditAction } from '../audit/audit-actions';
import { Audit } from '../audit/audit.decorator';
import { AuthRequest } from '../auth/auth-request';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ErrorResponseDto } from '../common/dto/error-response.dto';
import { DiskUpload, diskUpload } from '../documents/document-files';
import { User } from '../users/entities/user.entity';
import { ProposalPdfUploadDto } from './dto/proposal-pdf-upload.dto';
import { ProposalResponseDto } from './dto/proposal-response.dto';
import { ProposalPdfService, proposalPdfDirectory } from './proposal-pdf.service';
import { ProposalQueryService } from './proposal-query.service';

const pdfUpload = diskUpload(proposalPdfDirectory, 0, (extension, mimeType) =>
  extension === '.pdf' && mimeType === 'application/pdf', 'Choose a PDF file');

@ApiTags('Proposals')
@ApiBearerAuth()
@ApiBadRequestResponse({ type: ErrorResponseDto })
@ApiUnauthorizedResponse({ type: ErrorResponseDto })
@ApiNotFoundResponse({ type: ErrorResponseDto })
@Controller('proposals/:id/pdf')
export class ProposalPdfController {
  constructor(private readonly files: ProposalPdfService, private readonly queries: ProposalQueryService) {}

  @Post()
  @Audit(AuditAction.PROPOSAL_PDF_UPLOAD, 'Proposal')
  @UseInterceptors(pdfUpload)
  @ApiOperation({ summary: 'Upload or replace a PDF on a proposal you can edit' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({ type: ProposalPdfUploadDto })
  @ApiCreatedResponse({ type: ProposalResponseDto })
  @ApiForbiddenResponse({ type: ErrorResponseDto })
  @ApiConflictResponse({ type: ErrorResponseDto })
  @ApiPayloadTooLargeResponse({ type: ErrorResponseDto })
  upload(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string, @Req() req: AuthRequest,
    @UploadedFile() file: DiskUpload | undefined) {
    req.auditEntityId = id;
    return this.files.upload(req, user, id, file);
  }

  @Delete()
  @HttpCode(204)
  @Audit(AuditAction.PROPOSAL_PDF_REMOVE, 'Proposal')
  @ApiOperation({ summary: 'Remove the PDF from a proposal you can edit' })
  @ApiNoContentResponse()
  @ApiForbiddenResponse({ type: ErrorResponseDto })
  @ApiConflictResponse({ type: ErrorResponseDto })
  remove(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string, @Req() req: AuthRequest) {
    req.auditEntityId = id;
    return this.files.remove(req, user, id);
  }

  @Get()
  @ApiOperation({ summary: 'Download a proposal PDF you can access' })
  @ApiProduces('application/pdf')
  @ApiOkResponse({ schema: { type: 'string', format: 'binary' } })
  async download(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string, @Res() response: Response) {
    const file = await this.queries.pdf(user, id);
    await new Promise<void>((resolve, reject) => {
      response.download(file.storedName, file.originalName, {
        root: proposalPdfDirectory,
        headers: { 'Content-Type': 'application/pdf', 'Cache-Control': 'private, no-store' },
      }, (error) => {
        if (!error || response.headersSent) resolve();
        else reject(new NotFoundException('The proposal PDF is unavailable'));
      });
    });
  }
}
