import { Body, Controller, Get, HttpCode, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ApiBadRequestResponse, ApiBearerAuth, ApiConflictResponse, ApiCookieAuth,
  ApiCreatedResponse, ApiForbiddenResponse, ApiNoContentResponse, ApiOkResponse,
  ApiOperation, ApiResponse, ApiTags, ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { CookieOptions, Response } from 'express';
import { AuditAction } from '../audit/audit-actions';
import { Audit } from '../audit/audit.decorator';
import { ErrorResponseDto } from '../common/dto/error-response.dto';
import { User } from '../users/entities/user.entity';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { SessionResponseDto } from './dto/session-response.dto';
import { UserDto } from './dto/user.dto';
import { UserResponseDto } from './dto/user-response.dto';
import { AuthRequest } from './auth-request';
import { CurrentUser } from './decorators/current-user.decorator';
import { Public } from './decorators/public.decorator';
import { AuthService, REFRESH_TTL_MS } from './auth.service';

export const REFRESH_COOKIE = 'researchhub_refresh';

@ApiTags('Authentication')
@ApiResponse({ status: 429, type: ErrorResponseDto })
@UseGuards(ThrottlerGuard)
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService, private readonly config: ConfigService) {}

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Audit(AuditAction.REGISTER, 'User')
  @Post('register')
  @ApiOperation({ summary: 'Register a researcher account' })
  @ApiCreatedResponse({ type: SessionResponseDto })
  @ApiBadRequestResponse({ type: ErrorResponseDto })
  @ApiConflictResponse({ type: ErrorResponseDto })
  @ApiForbiddenResponse({ type: ErrorResponseDto })
  async register(@Body() dto: RegisterDto, @Req() request: AuthRequest, @Res({ passthrough: true }) res: Response) {
    const session = await this.auth.register(dto, request.auditManager!);
    request.auditActorId = session.user.id;
    return this.session(res, session);
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Audit(AuditAction.LOGIN, 'User')
  @Post('login')
  @HttpCode(200)
  @ApiOperation({ summary: 'Sign in and start a session' })
  @ApiOkResponse({ type: SessionResponseDto })
  @ApiBadRequestResponse({ type: ErrorResponseDto })
  @ApiUnauthorizedResponse({ type: ErrorResponseDto })
  @ApiForbiddenResponse({ type: ErrorResponseDto })
  async login(@Body() dto: LoginDto, @Req() request: AuthRequest, @Res({ passthrough: true }) res: Response) {
    const session = await this.auth.login(dto, request.auditManager!);
    request.auditActorId = session.user.id;
    return this.session(res, session);
  }

  @Public()
  @Post('refresh')
  @HttpCode(200)
  @ApiCookieAuth()
  @ApiOperation({ summary: 'Rotate the refresh cookie and issue a new access token' })
  @ApiOkResponse({ type: SessionResponseDto })
  @ApiUnauthorizedResponse({ type: ErrorResponseDto })
  @ApiForbiddenResponse({ type: ErrorResponseDto })
  async refresh(@Req() request: AuthRequest, @Res({ passthrough: true }) res: Response) {
    return this.session(res, await this.auth.refresh(request.cookies[REFRESH_COOKIE]));
  }

  @Public()
  @Audit(AuditAction.LOGOUT, 'User')
  @Post('logout')
  @HttpCode(204)
  @ApiCookieAuth()
  @ApiOperation({ summary: 'Revoke the current refresh session and clear its cookie' })
  @ApiNoContentResponse()
  @ApiForbiddenResponse({ type: ErrorResponseDto })
  async logout(@Req() request: AuthRequest, @Res({ passthrough: true }) res: Response) {
    request.auditActorId = await this.auth.logout(request.cookies[REFRESH_COOKIE], request.auditManager!);
    res.clearCookie(REFRESH_COOKIE, this.cookieOptions());
  }

  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get the signed-in user' })
  @ApiOkResponse({ type: UserResponseDto })
  @ApiUnauthorizedResponse({ type: ErrorResponseDto })
  me(@CurrentUser() user: User) {
    return UserDto.from(user);
  }

  private session(res: Response, { refreshToken, ...body }: Awaited<ReturnType<AuthService['refresh']>>) {
    res.cookie(REFRESH_COOKIE, refreshToken, { ...this.cookieOptions(), maxAge: REFRESH_TTL_MS });
    return body;
  }

  private cookieOptions(): CookieOptions {
    return {
      httpOnly: true,
      secure: this.config.get('NODE_ENV') === 'production',
      sameSite: 'lax',
      path: '/api/auth',
    };
  }
}
