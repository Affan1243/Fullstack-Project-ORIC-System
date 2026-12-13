import { Controller, Get, Query } from '@nestjs/common';
import { ApiBadRequestResponse, ApiBearerAuth, ApiForbiddenResponse, ApiOkResponse, ApiOperation, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { ErrorResponseDto } from '../common/dto/error-response.dto';
import { PaginationDto } from '../common/dto/pagination.dto';
import { ProposalPageDto } from '../proposals/dto/proposal-page.dto';
import { Role, User } from '../users/entities/user.entity';
import { SupervisedProjectPageDto } from './dto/supervised-project-page.dto';
import { SupervisedProposalQueryDto } from './dto/supervised-proposal-query.dto';
import { SupervisionService } from './supervision.service';

@ApiTags('Supervision')
@ApiBearerAuth()
@ApiBadRequestResponse({ type: ErrorResponseDto })
@ApiUnauthorizedResponse({ type: ErrorResponseDto })
@ApiForbiddenResponse({ type: ErrorResponseDto })
@Roles(Role.SUPERVISOR, Role.ADMIN)
@Controller('supervision')
export class SupervisionController {
  constructor(private readonly supervision: SupervisionService) {}

  @Get('proposals')
  @ApiOperation({ summary: 'List supervised proposals with an optional status filter' })
  @ApiOkResponse({ type: ProposalPageDto })
  proposals(@CurrentUser() user: User, @Query() query: SupervisedProposalQueryDto) {
    return this.supervision.proposals(user, query);
  }

  @Get('projects')
  @ApiOperation({ summary: 'List supervised projects with progress, overdue tasks, and funding by currency' })
  @ApiOkResponse({ type: SupervisedProjectPageDto })
  projects(@CurrentUser() user: User, @Query() query: PaginationDto) {
    return this.supervision.projects(user, query);
  }
}
