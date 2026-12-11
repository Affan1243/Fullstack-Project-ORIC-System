import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Query, Req } from '@nestjs/common';
import { ApiBadRequestResponse, ApiBearerAuth, ApiConflictResponse, ApiForbiddenResponse, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { AuditAction } from '../audit/audit-actions';
import { Audit } from '../audit/audit.decorator';
import { AuthRequest } from '../auth/auth-request';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { ErrorResponseDto } from '../common/dto/error-response.dto';
import { Role, User } from './entities/user.entity';
import { AdminUserDto } from './dto/admin-user.dto';
import { ProfileDetailResponseDto } from './dto/profile-detail-response.dto';
import { ProfileDto } from './dto/profile.dto';
import { ProfileResponseDto } from './dto/profile-response.dto';
import { UserLookupDto } from './dto/user-lookup.dto';
import { UserLookupPageDto } from './dto/user-lookup-page.dto';
import { UserPageDto } from './dto/user-page.dto';
import { UsersQueryDto } from './dto/users-query.dto';
import { UsersService } from './users.service';

@ApiTags('Users')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ type: ErrorResponseDto })
@ApiBadRequestResponse({ type: ErrorResponseDto })
@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Search, filter, and list user accounts' })
  @ApiOkResponse({ type: UserPageDto })
  @ApiForbiddenResponse({ type: ErrorResponseDto })
  list(@Query() query: UsersQueryDto) {
    return this.users.list(query);
  }

  @Patch('me')
  @Audit(AuditAction.PROFILE_UPDATE, 'User')
  @ApiOperation({ summary: 'Update your own profile' })
  @ApiOkResponse({ type: ProfileResponseDto })
  updateProfile(@CurrentUser() user: User, @Body() dto: ProfileDto, @Req() req: AuthRequest) {
    return this.users.updateProfile(req.auditManager!, user.id, dto);
  }

  @Get('lookup')
  @ApiOperation({ summary: 'Find active users by name or department, or list active supervisors' })
  @ApiOkResponse({ type: UserLookupPageDto })
  lookup(@Query() query: UserLookupDto) {
    return this.users.lookup(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'View a user profile' })
  @ApiOkResponse({ type: ProfileDetailResponseDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  profile(@Param('id', ParseUUIDPipe) id: string) {
    return this.users.profile(id);
  }

  @Patch(':id')
  @Roles(Role.ADMIN)
  @Audit(AuditAction.USER_UPDATE, 'User')
  @ApiOperation({ summary: 'Change a user role or account status' })
  @ApiOkResponse({ type: ProfileResponseDto })
  @ApiForbiddenResponse({ type: ErrorResponseDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  @ApiConflictResponse({ type: ErrorResponseDto })
  updateUser(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: User, @Body() dto: AdminUserDto, @Req() req: AuthRequest) {
    req.auditEntityId = id;
    req.auditMetadata = { role: dto.role, isActive: dto.isActive };
    return this.users.updateUser(req.auditManager!, user, id, dto);
  }
}
