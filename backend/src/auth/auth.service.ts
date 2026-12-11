import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { createHash, randomUUID } from 'node:crypto';
import { DataSource, EntityManager, LessThan, QueryFailedError } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { UserDto } from './dto/user.dto';
import { RefreshToken } from './entities/refresh-token.entity';

export const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const HASH_ROUNDS = 12;
const INVALID_PASSWORD_HASH = '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6Ttx60q83spRPZ1/oSu6R4Wq3V8sG';

interface RefreshClaims {
  sub: string;
  jti: string;
  kind: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly db: DataSource,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async register({ password, ...details }: RegisterDto, manager: EntityManager) {
    const passwordHash = await bcrypt.hash(password, HASH_ROUNDS);
    try {
      const user = await manager.save(manager.create(User, { ...details, passwordHash }));
      return this.issueSession(manager, user);
    } catch (error) {
      if (error instanceof QueryFailedError &&
          (error.driverError as { constraint?: string }).constraint === 'UQ_users_email') {
        throw new ConflictException('An account already exists for this email');
      }
      throw error;
    }
  }

  async login({ email, password }: LoginDto, manager: EntityManager) {
    const user = await manager.createQueryBuilder(User, 'user')
      .addSelect('user.passwordHash').where('user.email = :email', { email }).getOne();
    const valid = await bcrypt.compare(password, user?.passwordHash ?? INVALID_PASSWORD_HASH);
    if (!valid || !user?.isActive) throw new UnauthorizedException('Email or password is incorrect');
    return this.issueSession(manager, user);
  }

  async refresh(token?: string) {
    const claims = await this.verifyRefresh(token);
    if (!token || !claims) throw new UnauthorizedException('Your session has expired');

    return this.db.transaction(async (manager) => {
      const session = await this.findSession(manager, claims, token);
      if (!session) throw new UnauthorizedException('Your session has expired');
      const user = await manager.findOneBy(User, { id: claims.sub, isActive: true });
      if (!user) throw new UnauthorizedException('Account unavailable');
      await manager.delete(RefreshToken, session.id);
      return this.issueSession(manager, user);
    });
  }

  async logout(token: string | undefined, manager: EntityManager) {
    const claims = await this.verifyRefresh(token);
    if (!token || !claims) return;
    const session = await this.findSession(manager, claims, token);
    if (!session) return;
    await manager.delete(RefreshToken, session.id);
    return session.userId;
  }

  private async verifyRefresh(token?: string): Promise<RefreshClaims | undefined> {
    if (!token) return;
    try {
      const claims = await this.jwt.verifyAsync<RefreshClaims>(token, {
        secret: this.config.getOrThrow('JWT_REFRESH_SECRET'), algorithms: ['HS256'],
      });
      if (claims.kind === 'refresh' && claims.sub && claims.jti) return claims;
    } catch {
      return;
    }
  }

  private async findSession(manager: EntityManager, claims: RefreshClaims, token: string) {
    const session = await manager.createQueryBuilder(RefreshToken, 'session')
      .addSelect('session.tokenHash')
      .setLock('pessimistic_write')
      .where('session.id = :id AND session.userId = :userId', { id: claims.jti, userId: claims.sub })
      .getOne();
    if (!session || session.expiresAt <= new Date()) return;
    if (await bcrypt.compare(this.digest(token), session.tokenHash)) return session;
  }

  private async issueSession(manager: EntityManager, user: User) {
    const id = randomUUID();
    const expiresAt = new Date(Date.now() + REFRESH_TTL_MS);
    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync({ sub: user.id, kind: 'access' }, {
        secret: this.config.getOrThrow('JWT_ACCESS_SECRET'), expiresIn: '15m',
      }),
      this.jwt.signAsync({ sub: user.id, jti: id, kind: 'refresh' }, {
        secret: this.config.getOrThrow('JWT_REFRESH_SECRET'), expiresIn: '7d',
      }),
    ]);
    const tokenHash = await bcrypt.hash(this.digest(refreshToken), HASH_ROUNDS);
    await manager.delete(RefreshToken, { userId: user.id, expiresAt: LessThan(new Date()) });
    await manager.insert(RefreshToken, { id, userId: user.id, tokenHash, expiresAt });
    return { accessToken, refreshToken, user: UserDto.from(user) };
  }

  private digest(token: string) {
    // A JWT exceeds bcrypt's 72-byte input limit.
    return createHash('sha256').update(token).digest('base64');
  }
}
