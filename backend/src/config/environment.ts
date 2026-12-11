export function validateEnvironment(env: Record<string, unknown>) {
  const required = (key: string) => {
    const value = env[key];
    if (typeof value !== 'string' || !value.trim()) throw new Error(`${key} is required`);
    return value;
  };

  const NODE_ENV = env.NODE_ENV ?? 'development';
  if (!['development', 'test', 'production'].includes(String(NODE_ENV))) {
    throw new Error('NODE_ENV must be development, test, or production');
  }
  const PORT = Number(env.PORT ?? 3000);
  if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) throw new Error('PORT is invalid');
  const DATABASE_URL = required('DATABASE_URL');
  if (!/^postgres(?:ql)?:$/.test(new URL(DATABASE_URL).protocol)) {
    throw new Error('DATABASE_URL must use PostgreSQL');
  }
  const FRONTEND_ORIGIN = required('FRONTEND_ORIGIN');
  const origin = new URL(FRONTEND_ORIGIN);
  if (origin.origin !== FRONTEND_ORIGIN || !['http:', 'https:'].includes(origin.protocol)) {
    throw new Error('FRONTEND_ORIGIN must be an HTTP(S) origin without a trailing slash');
  }
  const JWT_ACCESS_SECRET = required('JWT_ACCESS_SECRET');
  const JWT_REFRESH_SECRET = required('JWT_REFRESH_SECRET');
  if (JWT_ACCESS_SECRET.length < 32 || JWT_REFRESH_SECRET.length < 32 ||
      JWT_ACCESS_SECRET === JWT_REFRESH_SECRET) {
    throw new Error('JWT secrets must be distinct and at least 32 characters long');
  }
  if (NODE_ENV === 'production' && (origin.protocol !== 'https:' ||
      [JWT_ACCESS_SECRET, JWT_REFRESH_SECRET].some((secret) => secret.startsWith('local-researchhub-')))) {
    throw new Error('Production requires HTTPS and non-development JWT secrets');
  }
  return { ...env, NODE_ENV, PORT, DATABASE_URL, FRONTEND_ORIGIN, JWT_ACCESS_SECRET, JWT_REFRESH_SECRET };
}
