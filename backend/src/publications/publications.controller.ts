import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query, Req } from '@nestjs/common';
import { ApiBadRequestResponse, ApiBearerAuth, ApiConflictResponse, ApiForbiddenResponse, ApiNotFoundResponse, ApiOperation, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { AuditAction } from '../audit/audit-actions';
import { Audit } from '../audit/audit.decorator';
import { AuthRequest } from '../auth/auth-request';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { ErrorResponseDto } from '../common/dto/error-response.dto';
import { Role, User } from '../users/entities/user.entity';
import { CreatePublicationDto } from './dto/create-publication.dto';
import { PublicationsQueryDto } from './dto/publications-query.dto';
import { UpdatePublicationDto } from './dto/update-publication.dto';
import { PublicationsService } from './publications.service';

@ApiTags('Publications')
@ApiBearerAuth()
@ApiBadRequestResponse({ type: ErrorResponseDto })
@ApiUnauthorizedResponse({ type: ErrorResponseDto })
@Controller('publications')
export class PublicationsController {
  constructor(private readonly publications: PublicationsService) {}

  @Get()
  @ApiOperation({ summary: 'Search, filter, and list research publications' })
  list(@Query() query: PublicationsQueryDto) { return this.publications.list(query); }

  @Get(':id')
  @ApiOperation({ summary: 'Read a publication and its authors' })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  detail(@Param('id', ParseUUIDPipe) id: string) { return this.publications.detail(id); }

  @Post()
  @Roles(Role.RESEARCHER, Role.SUPERVISOR, Role.ADMIN)
  @Audit(AuditAction.PUBLICATION_CREATE, 'Publication')
  @ApiOperation({ summary: 'Create a publication with registered and external authors' })
  @ApiForbiddenResponse({ type: ErrorResponseDto })
  @ApiConflictResponse({ type: ErrorResponseDto })
  async create(@CurrentUser() user: User, @Body() body: CreatePublicationDto, @Req() req: AuthRequest) {
    const publication = await this.publications.create(req.auditManager!, user, body);
    req.auditEntityId = publication.id;
    return publication;
  }

  @Patch(':id')
  @Audit(AuditAction.PUBLICATION_UPDATE, 'Publication')
  @ApiOperation({ summary: 'Update a publication as its creator or an administrator' })
  @ApiForbiddenResponse({ type: ErrorResponseDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  @ApiConflictResponse({ type: ErrorResponseDto })
  update(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string, @Body() body: UpdatePublicationDto, @Req() req: AuthRequest) {
    req.auditEntityId = id;
    return this.publications.update(req.auditManager!, user, id, body);
  }

  @Delete(':id') @HttpCode(204)
  @Audit(AuditAction.PUBLICATION_DELETE, 'Publication')
  @ApiOperation({ summary: 'Delete a publication as its creator or an administrator' })
  @ApiForbiddenResponse({ type: ErrorResponseDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  remove(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string, @Req() req: AuthRequest) {
    req.auditEntityId = id;
    return this.publications.remove(req.auditManager!, user, id);
  }
}
