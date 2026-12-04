export interface EnvConfig {
  NODE_ENV: 'development' | 'production' | 'test';
  PORT: number;
  CORS_ORIGIN: string;
  DATABASE_URL: string;
  JWT_ACCESS_SECRET: string;
  JWT_REFRESH_SECRET: string;
  JWT_ACCESS_TTL: string;
  JWT_REFRESH_TTL: string;
}

const NODE_ENVS = ['development', 'production', 'test'] as const;

/**
 * Runs before the app boots. Missing or malformed variables stop startup
 * instead of failing later on a request.
 */
export function validateEnv(raw: Record<string, unknown>): EnvConfig {
  const nodeEnv = String(raw.NODE_ENV ?? 'development');
  if (!NODE_ENVS.includes(nodeEnv as EnvConfig['NODE_ENV'])) {
    throw new Error(`NODE_ENV must be one of ${NODE_ENVS.join(', ')}`);
  }

  const databaseUrl = String(raw.DATABASE_URL ?? '').trim();
  if (!databaseUrl.startsWith('postgresql://') && !databaseUrl.startsWith('postgres://')) {
    throw new Error('DATABASE_URL must be a PostgreSQL connection string');
  }

  const port = Number(raw.PORT ?? 3001);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535');
  }

  const accessSecret = String(raw.JWT_ACCESS_SECRET ?? '').trim();
  const refreshSecret = String(raw.JWT_REFRESH_SECRET ?? '').trim();
  if (!accessSecret || !refreshSecret) {
    throw new Error('JWT_ACCESS_SECRET and JWT_REFRESH_SECRET are required');
  }
  if (accessSecret === refreshSecret) {
    throw new Error('JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must differ');
  }
  if (nodeEnv === 'production' && (accessSecret.length < 32 || refreshSecret.length < 32)) {
    throw new Error('JWT secrets must be at least 32 characters in production');
  }

  return {
    NODE_ENV: nodeEnv as EnvConfig['NODE_ENV'],
    PORT: port,
    CORS_ORIGIN: String(raw.CORS_ORIGIN ?? 'http://localhost:3000'),
    DATABASE_URL: databaseUrl,
    JWT_ACCESS_SECRET: accessSecret,
    JWT_REFRESH_SECRET: refreshSecret,
    JWT_ACCESS_TTL: String(raw.JWT_ACCESS_TTL ?? '15m'),
    JWT_REFRESH_TTL: String(raw.JWT_REFRESH_TTL ?? '7d'),
  };
}
