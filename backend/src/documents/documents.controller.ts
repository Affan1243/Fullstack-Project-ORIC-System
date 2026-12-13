import { Body, Controller, Delete, Get, HttpCode, NotFoundException, Param, ParseIntPipe, ParseUUIDPipe, Post, Query, Req, Res, UploadedFile, UseInterceptors } from '@nestjs/common';
import { ApiBadRequestResponse, ApiBearerAuth, ApiBody, ApiConsumes, ApiForbiddenResponse, ApiNotFoundResponse, ApiOperation, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { Response } from 'express';
import { AuditAction } from '../audit/audit-actions';
import { Audit } from '../audit/audit.decorator';
import { AuthRequest } from '../auth/auth-request';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ErrorResponseDto } from '../common/dto/error-response.dto';
import { PaginationDto } from '../common/dto/pagination.dto';
import { User } from '../users/entities/user.entity';
import { DiskUpload, documentUpload, uploadDirectory } from './document-files';
import { DocumentsService } from './documents.service';
import { DocumentUploadBody } from './dto/document-upload-body.dto';
import { UploadDocumentDto } from './dto/upload-document.dto';
import { VersionUploadBody } from './dto/version-upload-body.dto';
import { UploadVersionDto } from './dto/upload-version.dto';

@ApiTags('Documents')
@ApiBearerAuth()
@ApiBadRequestResponse({ type: ErrorResponseDto })
@ApiUnauthorizedResponse({ type: ErrorResponseDto })
@ApiNotFoundResponse({ type: ErrorResponseDto })
@Controller('projects/:projectId/documents')
export class DocumentsController {
  constructor(private readonly documents: DocumentsService) {}

  @Get()
  @ApiOperation({ summary: 'List documents on a project you can access' })
  list(@CurrentUser() user: User, @Param('projectId', ParseUUIDPipe) projectId: string, @Query() query: PaginationDto) {
    return this.documents.list(user, projectId, query);
  }

  @Post()
  @Audit(AuditAction.DOCUMENT_UPLOAD, 'Document')
  @UseInterceptors(documentUpload)
  @ApiOperation({ summary: 'Upload the first version of a document' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({ type: DocumentUploadBody })
  async create(@CurrentUser() user: User, @Param('projectId', ParseUUIDPipe) projectId: string, @Body() body: UploadDocumentDto,
    @UploadedFile() file: DiskUpload | undefined, @Req() req: AuthRequest) {
    const document = await this.documents.create(req.auditManager!, user, projectId, body, file);
    req.auditEntityId = document.id;
    req.auditMetadata = { projectId };
    return document;
  }

  @Get(':id/versions')
  @ApiOperation({ summary: 'List document versions' })
  versions(@CurrentUser() user: User, @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('id', ParseUUIDPipe) id: string, @Query() query: PaginationDto) {
    return this.documents.versions(user, projectId, id, query);
  }

  @Post(':id/versions')
  @Audit(AuditAction.DOCUMENT_VERSION_UPLOAD, 'Document')
  @UseInterceptors(documentUpload)
  @ApiOperation({ summary: 'Upload the next version of a document' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({ type: VersionUploadBody })
  async addVersion(@CurrentUser() user: User, @Param('projectId', ParseUUIDPipe) projectId: string, @Param('id', ParseUUIDPipe) id: string,
    @Body() body: UploadVersionDto, @UploadedFile() file: DiskUpload | undefined, @Req() req: AuthRequest) {
    const version = await this.documents.addVersion(req.auditManager!, user, projectId, id, body.changeNote, file);
    req.auditEntityId = id;
    req.auditMetadata = { projectId, versionNumber: version.versionNumber };
    return version;
  }

  @Get(':id/versions/:versionNumber/download')
  @ApiOperation({ summary: 'Download a specific document version after checking project access' })
  async download(@CurrentUser() user: User, @Param('projectId', ParseUUIDPipe) projectId: string, @Param('id', ParseUUIDPipe) id: string,
    @Param('versionNumber', ParseIntPipe) versionNumber: number, @Res() response: Response) {
    if (versionNumber < 1 || versionNumber > 2147483647) throw new NotFoundException('Document version not found');
    const version = await this.documents.download(user, projectId, id, versionNumber);
    await new Promise<void>((resolve, reject) => {
      response.download(version.storedName, version.originalName, {
        root: uploadDirectory,
        headers: { 'Content-Type': version.mimeType, 'Cache-Control': 'private, no-store' },
      }, (error) => {
        if (!error || response.headersSent) resolve();
        else reject(new NotFoundException('The file is unavailable'));
      });
    });
  }

  @Delete(':id')
  @HttpCode(204)
  @Audit(AuditAction.DOCUMENT_DELETE, 'Document')
  @ApiOperation({ summary: 'Soft-delete a document as the lead or an administrator' })
  @ApiForbiddenResponse({ type: ErrorResponseDto })
  remove(@CurrentUser() user: User, @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('id', ParseUUIDPipe) id: string, @Req() req: AuthRequest) {
    req.auditEntityId = id;
    req.auditMetadata = { projectId };
    return this.documents.remove(req.auditManager!, user, projectId, id);
  }
}
