const assert = require('node:assert/strict');
const { createHash, randomUUID } = require('node:crypto');
const test = require('node:test');
const bcrypt = require('bcrypt');
const { ConfigService } = require('@nestjs/config');
const { JwtService } = require('@nestjs/jwt');
const { AuthService } = require('../dist/auth/auth.service');
const { RefreshToken } = require('../dist/auth/entities/refresh-token.entity');
const { Role, User } = require('../dist/users/entities/user.entity');

test('login validates the password; refresh rotates a hashed session and rejects replay', async () => {
  const password = 'SamplingStudy26!';
  const user = {
    id: randomUUID(), email: 'mira@example.edu', passwordHash: await bcrypt.hash(password, 4),
    isActive: true, role: Role.RESEARCHER, firstName: 'Mira', lastName: 'Shah',
  };
  const sessions = new Map();
  const manager = {
    createQueryBuilder(entity) {
      let filters;
      let locked = false;
      return {
        addSelect() { return this; },
        where(_sql, parameters) { filters = parameters; return this; },
        setLock(mode) { assert.equal(mode, 'pessimistic_write'); locked = true; return this; },
        async getOne() {
          if (entity === User) return filters.email === user.email ? user : null;
          assert.equal(entity, RefreshToken);
          assert.ok(locked);
          const session = sessions.get(filters.id);
          return session?.userId === filters.userId ? session : null;
        },
      };
    },
    findOneBy: async (_entity, filters) => filters.id === user.id && filters.isActive === user.isActive ? user : null,
    delete: async (_entity, id) => { if (typeof id === 'string') sessions.delete(id); },
    insert: async (_entity, session) => { sessions.set(session.id, session); },
  };
  const jwt = new JwtService();
  const config = new ConfigService({ JWT_ACCESS_SECRET: randomUUID(), JWT_REFRESH_SECRET: randomUUID() });
  const auth = new AuthService({ transaction: (run) => run(manager) }, jwt, config);
  const unauthorized = (error) => error.getStatus() === 401;
  await assert.rejects(auth.login({ email: user.email, password: 'incorrect' }, manager), unauthorized);
  const original = await auth.login({ email: user.email, password }, manager);
  assert.equal(original.user.id, user.id);
  assert.equal(original.user.passwordHash, undefined);
  const access = jwt.verify(original.accessToken, { secret: config.get('JWT_ACCESS_SECRET') });
  assert.equal(access.sub, user.id);
  assert.equal(access.exp - access.iat, 900);
  const refresh = jwt.verify(original.refreshToken, { secret: config.get('JWT_REFRESH_SECRET') });
  assert.equal(refresh.exp - refresh.iat, 604800);
  assert.ok(await bcrypt.compare(createHash('sha256').update(original.refreshToken).digest('base64'), sessions.get(refresh.jti).tokenHash));
  const rotated = await auth.refresh(original.refreshToken);
  assert.notEqual(rotated.refreshToken, original.refreshToken);
  assert.equal(sessions.size, 1);
  assert.ok(!sessions.has(refresh.jti));
  await assert.rejects(auth.refresh(original.refreshToken), unauthorized);
  user.isActive = false;
  await assert.rejects(auth.refresh(rotated.refreshToken), unauthorized);
});
