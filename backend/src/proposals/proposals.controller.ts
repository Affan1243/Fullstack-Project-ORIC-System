import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query, Req } from '@nestjs/common';
import { ApiBadRequestResponse, ApiBearerAuth, ApiConflictResponse, ApiCreatedResponse, ApiForbiddenResponse, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { AuditAction } from '../audit/audit-actions';
import { Audit } from '../audit/audit.decorator';
import { AuthRequest } from '../auth/auth-request';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { ErrorResponseDto } from '../common/dto/error-response.dto';
import { PaginationDto } from '../common/dto/pagination.dto';
import { Role, User } from '../users/entities/user.entity';
import { AssignReviewersDto } from './dto/assign-reviewers.dto';
import { CreateProposalDto } from './dto/create-proposal.dto';
import { DecideProposalDto } from './dto/decide-proposal.dto';
import { ProposalPageDto } from './dto/proposal-page.dto';
import { ProposalQueryDto } from './dto/proposal-query.dto';
import { ProposalResponseDto } from './dto/proposal-response.dto';
import { ReviewQueueDto } from './dto/review-queue.dto';
import { ReviewResponseDto } from './dto/review-response.dto';
import { SubmitReviewDto } from './dto/submit-review.dto';
import { UpdateProposalDto } from './dto/update-proposal.dto';
import { ProposalsService } from './proposals.service';
import { ProposalQueryService } from './proposal-query.service';

const authors = [Role.RESEARCHER, Role.SUPERVISOR, Role.ADMIN];

@ApiTags('Proposals')
@ApiBearerAuth()
@ApiBadRequestResponse({ type: ErrorResponseDto })
@ApiUnauthorizedResponse({ type: ErrorResponseDto })
@Controller('proposals')
export class ProposalsController {
  constructor(private readonly proposals: ProposalsService, private readonly queries: ProposalQueryService) {}

  @Post()
  @Roles(...authors)
  @Audit(AuditAction.PROPOSAL_CREATE, 'Proposal')
  @ApiOperation({ summary: 'Create a draft proposal' })
  @ApiCreatedResponse({ type: ProposalResponseDto })
  @ApiForbiddenResponse({ type: ErrorResponseDto })
  @ApiConflictResponse({ type: ErrorResponseDto })
  async create(@CurrentUser() user: User, @Body() fields: CreateProposalDto, @Req() req: AuthRequest) {
    const proposal = await this.proposals.create(req.auditManager!, user, fields);
    req.auditEntityId = proposal.id;
    return proposal;
  }

  @Get()
  @ApiOperation({ summary: 'List proposals visible to your account' })
  @ApiOkResponse({ type: ProposalPageDto })
  list(@CurrentUser() user: User, @Query() query: ProposalQueryDto) {
    return this.queries.list(user, query);
  }

  @Get('review-queue')
  @Roles(Role.REVIEWER)
  @ApiOperation({ summary: 'List your review assignments' })
  @ApiOkResponse({ type: ReviewQueueDto })
  @ApiForbiddenResponse({ type: ErrorResponseDto })
  queue(@CurrentUser() user: User, @Query() query: PaginationDto) {
    return this.queries.queue(user.id, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'View a proposal and its visible reviews' })
  @ApiOkResponse({ type: ProposalResponseDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  detail(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.queries.detail(user, id);
  }

  @Patch(':id')
  @Roles(...authors)
  @ApiOperation({ summary: 'Edit a draft or a proposal returned for revision' })
  @ApiOkResponse({ type: ProposalResponseDto })
  @ApiForbiddenResponse({ type: ErrorResponseDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  @ApiConflictResponse({ type: ErrorResponseDto })
  update(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string, @Body() fields: UpdateProposalDto) {
    return this.proposals.update(user, id, fields);
  }

  @Post(':id/submit')
  @HttpCode(200)
  @Roles(...authors)
  @Audit(AuditAction.PROPOSAL_SUBMIT, 'Proposal')
  @ApiOperation({ summary: 'Submit a draft or resubmit an edited revision' })
  @ApiOkResponse({ type: ProposalResponseDto })
  @ApiForbiddenResponse({ type: ErrorResponseDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  @ApiConflictResponse({ type: ErrorResponseDto })
  submit(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string, @Req() req: AuthRequest) {
    req.auditEntityId = id;
    return this.proposals.submit(req.auditManager!, user, id);
  }

  @Post(':id/assign-reviewers')
  @HttpCode(200)
  @Roles(Role.ADMIN)
  @Audit(AuditAction.REVIEWER_ASSIGN, 'Proposal')
  @ApiOperation({ summary: 'Assign one or more reviewers and start review' })
  @ApiOkResponse({ type: ProposalResponseDto })
  @ApiForbiddenResponse({ type: ErrorResponseDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  @ApiConflictResponse({ type: ErrorResponseDto })
  assign(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string, @Body() dto: AssignReviewersDto, @Req() req: AuthRequest) {
    req.auditEntityId = id;
    req.auditMetadata = { reviewerIds: dto.reviewerIds, dueDate: dto.dueDate };
    return this.proposals.assign(req.auditManager!, user, id, dto);
  }

  @Post(':id/reviews/:reviewId/submit')
  @HttpCode(200)
  @Roles(Role.REVIEWER)
  @Audit(AuditAction.REVIEW_SUBMIT, 'Review')
  @ApiOperation({ summary: 'Submit the scores and recommendation for your assignment' })
  @ApiOkResponse({ type: ReviewResponseDto })
  @ApiForbiddenResponse({ type: ErrorResponseDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  @ApiConflictResponse({ type: ErrorResponseDto })
  review(
    @CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string, @Param('reviewId', ParseUUIDPipe) reviewId: string,
    @Body() dto: SubmitReviewDto, @Req() req: AuthRequest,
  ) {
    req.auditEntityId = reviewId;
    req.auditMetadata = { proposalId: id, recommendation: dto.recommendation };
    return this.proposals.review(req.auditManager!, user, id, reviewId, dto);
  }

  @Post(':id/decision')
  @HttpCode(200)
  @Roles(Role.ADMIN)
  @Audit(AuditAction.PROPOSAL_DECISION, 'Proposal')
  @ApiOperation({ summary: 'Record the final decision after every review is submitted' })
  @ApiOkResponse({ type: ProposalResponseDto })
  @ApiForbiddenResponse({ type: ErrorResponseDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  @ApiConflictResponse({ type: ErrorResponseDto })
  decide(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string, @Body() dto: DecideProposalDto, @Req() req: AuthRequest) {
    req.auditEntityId = id;
    req.auditMetadata = { status: dto.status };
    return this.proposals.decide(req.auditManager!, id, dto, user, req.ip);
  }
}
