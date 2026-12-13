import { Body, Controller, HttpCode, Param, ParseUUIDPipe, Post, Req } from '@nestjs/common';
import { ApiBadRequestResponse, ApiBearerAuth, ApiConflictResponse, ApiForbiddenResponse, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { AuditAction } from '../audit/audit-actions';
import { Audit } from '../audit/audit.decorator';
import { AuthRequest } from '../auth/auth-request';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { ErrorResponseDto } from '../common/dto/error-response.dto';
import { Role, User } from '../users/entities/user.entity';
import { EndorseProposalDto } from './dto/endorse-proposal.dto';
import { ProposalResponseDto } from './dto/proposal-response.dto';
import { ReturnProposalDto } from './dto/return-proposal.dto';
import { ProposalEndorsementService } from './proposal-endorsement.service';

@ApiTags('Proposals')
@ApiBearerAuth()
@ApiBadRequestResponse({ type: ErrorResponseDto })
@ApiUnauthorizedResponse({ type: ErrorResponseDto })
@ApiForbiddenResponse({ type: ErrorResponseDto })
@ApiNotFoundResponse({ type: ErrorResponseDto })
@ApiConflictResponse({ type: ErrorResponseDto })
@Roles(Role.SUPERVISOR)
@Controller('proposals')
export class ProposalEndorsementController {
  constructor(private readonly endorsements: ProposalEndorsementService) {}

  @Post(':id/endorse')
  @HttpCode(200)
  @Audit(AuditAction.PROPOSAL_ENDORSE, 'Proposal')
  @ApiOperation({ summary: 'Endorse a submission assigned to you' })
  @ApiOkResponse({ type: ProposalResponseDto })
  endorse(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string, @Body() dto: EndorseProposalDto, @Req() req: AuthRequest) {
    req.auditEntityId = id;
    return this.endorsements.endorse(req.auditManager!, user, id, dto.note);
  }

  @Post(':id/return')
  @HttpCode(200)
  @Audit(AuditAction.PROPOSAL_RETURN, 'Proposal')
  @ApiOperation({ summary: 'Return an assigned submission for revision with a note' })
  @ApiOkResponse({ type: ProposalResponseDto })
  returnForRevision(@CurrentUser() user: User, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ReturnProposalDto, @Req() req: AuthRequest) {
    req.auditEntityId = id;
    return this.endorsements.returnForRevision(req.auditManager!, user, id, dto.note);
  }
}
