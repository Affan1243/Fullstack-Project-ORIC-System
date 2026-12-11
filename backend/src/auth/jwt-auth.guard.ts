import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { PUBLIC } from './decorators/public.decorator';
import { AuthRequest } from './auth-request';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  async canActivate(context: ExecutionContext) {
    if (this.reflector.getAllAndOverride<boolean>(PUBLIC, [context.getHandler(), context.getClass()])) {
      return true;
    }
    const request = context.switchToHttp().getRequest<AuthRequest>();
    const token = request.headers.authorization?.match(/^Bearer ([^ ]+)$/i)?.[1];
    if (!token) throw new UnauthorizedException('Sign in to continue');

    let userId: string;
    try {
      const claims = await this.jwt.verifyAsync<{ sub: string; kind: string }>(token, {
        secret: this.config.getOrThrow('JWT_ACCESS_SECRET'),
        algorithms: ['HS256'],
      });
      if (claims.kind !== 'access' || !claims.sub) throw new Error();
      userId = claims.sub;
    } catch {
      throw new UnauthorizedException('Access token is invalid or expired');
    }

    const user = await this.users.findOneBy({ id: userId, isActive: true });
    if (!user) throw new UnauthorizedException('Account unavailable');
    request.user = user;
    return true;
  }
}
