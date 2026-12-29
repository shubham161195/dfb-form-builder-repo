import fs from 'fs';
import path from 'path';

import dotenv from 'dotenv';

import { envInterface, DatabaseDialect } from './application/interfaces/env.interface';
import { assertValidConfig } from './application/config/env.schema';

// ---------------------------------------------------------------------------
// 1. Load environment variables
// ---------------------------------------------------------------------------
const env = process.env.NODE_ENV || 'local';

const envPath = path.join(__dirname, '../.env');
// NOENV=true skips the .env-file requirement (e.g. Docker, where compose injects vars).
if (process.env.NOENV === 'true') {
  dotenv.config();
} else if (!fs.existsSync(envPath)) {
  // eslint-disable-next-line no-console
  console.error(`Please create env file .env at ${envPath}`);
  process.exit(1);
} else {
  dotenv.config({ path: envPath });
}

// ---------------------------------------------------------------------------
// 2. Load per-environment defaults (treated as read-only)
// ---------------------------------------------------------------------------
let baseDefaults: envInterface;
try {
  // Synchronous require so config is available at module-eval time.
  const envModule = require(`./environment/${env}`);
  // Clone so the shared module export is never mutated by config assembly below.
  baseDefaults = structuredClone(envModule.default) as envInterface;
} catch (error) {
  // eslint-disable-next-line no-console
  console.error(`Failed to load environment file for "${env}":`, error);
  process.exit(1);
}

// ---------------------------------------------------------------------------
// 3. Typed env-var readers
// ---------------------------------------------------------------------------
const numEnv = (value: string | undefined, fallback: number): number => {
  if (value === undefined) return fallback;
  const parsed = parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const boolEnv = (value: string | undefined, fallback: boolean): boolean =>
  value === undefined ? fallback : value === 'true';

/** Recursively freeze the config so no consumer can mutate shared state at runtime. */
const deepFreeze = <T>(obj: T): T => {
  Object.freeze(obj);
  for (const key of Object.getOwnPropertyNames(obj)) {
    const value = (obj as Record<string, unknown>)[key];
    if (value && typeof value === 'object' && !Object.isFrozen(value)) {
      deepFreeze(value);
    }
  }
  return obj;
};

// ---------------------------------------------------------------------------
// 4. Assemble the resolved config (env vars override defaults) — immutably
// ---------------------------------------------------------------------------
const jwtDefaults = baseDefaults.jwt ?? { secret: '', expiresIn: '15m' };

const buildLogging = (base: envInterface['logging']): envInterface['logging'] => ({
  level: process.env.LOG_LEVEL || base.level,
  console: { enabled: boolEnv(process.env.LOG_CONSOLE_ENABLED, base.console.enabled) },
  file: {
    error: { enabled: boolEnv(process.env.LOG_FILE_ERROR_ENABLED, base.file.error.enabled) },
    info: { enabled: boolEnv(process.env.LOG_FILE_INFO_ENABLED, base.file.info.enabled) },
    combined: {
      enabled: boolEnv(process.env.LOG_FILE_COMBINED_ENABLED, base.file.combined.enabled),
    },
    access: {
      enabled: boolEnv(
        process.env.LOG_FILE_ACCESS_ENABLED,
        base.file.access?.enabled ?? false
      ),
    },
    fatal: {
      enabled: boolEnv(process.env.LOG_FILE_FATAL_ENABLED, base.file.fatal?.enabled ?? false),
    },
    maxSize: process.env.LOG_FILE_MAX_SIZE || base.file.maxSize,
    maxDays: process.env.LOG_FILE_MAX_DAYS || base.file.maxDays || '30d',
    datePattern: process.env.LOG_FILE_DATE_PATTERN || base.file.datePattern,
  },
  exception: { enabled: boolEnv(process.env.LOG_EXCEPTION_ENABLED, base.exception.enabled) },
  rejection: { enabled: boolEnv(process.env.LOG_REJECTION_ENABLED, base.rejection.enabled) },
  http: { enabled: boolEnv(process.env.LOG_HTTP_ENABLED, base.http.enabled) },
});

const buildCassandra = (
  base: NonNullable<envInterface['cassandra']>
): NonNullable<envInterface['cassandra']> => ({
  enabled: boolEnv(process.env.CASSANDRA_ENABLED, base.enabled),
  contactPoints: process.env.CASSANDRA_CONTACT_POINTS || base.contactPoints,
  keyspace: process.env.CASSANDRA_KEYSPACE || base.keyspace,
  localDataCenter: process.env.CASSANDRA_LOCAL_DC || base.localDataCenter,
  port: numEnv(process.env.CASSANDRA_PORT, base.port),
  connectTimeout: numEnv(process.env.CASSANDRA_CONNECT_TIMEOUT, base.connectTimeout),
});

const buildNewRelic = (base: envInterface['newRelic']): envInterface['newRelic'] => ({
  enabled: boolEnv(process.env.NEW_RELIC_ENABLED, base.enabled),
  licenseKey: process.env.NEW_RELIC_LICENSE_KEY || base.licenseKey,
  appName: process.env.NEW_RELIC_APP_NAME || base.appName,
  logLevel: process.env.NEW_RELIC_LOG_LEVEL || base.logLevel,
  distributedTracingEnabled: boolEnv(
    process.env.NEW_RELIC_DISTRIBUTED_TRACING_ENABLED,
    base.distributedTracingEnabled
  ),
  loggingEnabled: boolEnv(process.env.NEW_RELIC_LOGGING_ENABLED, base.loggingEnabled),
});

const resolved: envInterface = {
  ...baseDefaults,
  env,
  port: numEnv(process.env.PORT, baseDefaults.port),
  apiPrefix: process.env.API_PREFIX || baseDefaults.apiPrefix,
  encrypt_decrypt_key:
    process.env.ENCRYPT_DECRYPT_KEY?.trim() || baseDefaults.encrypt_decrypt_key?.trim() || '',
  database: {
    ...baseDefaults.database,
    driver: (process.env.DB_DRIVER ||
      baseDefaults.database?.driver ||
      'postgres') as DatabaseDialect,
    host: process.env.DB_HOST || baseDefaults.database?.host || '',
    port: numEnv(process.env.DB_PORT, baseDefaults.database?.port ?? 5432),
    name: process.env.DB_NAME || baseDefaults.database?.name || '',
    username: process.env.DB_USERNAME || baseDefaults.database?.username || '',
    password: process.env.DB_PASSWORD || baseDefaults.database?.password || '',
  },
  email: {
    ...baseDefaults.email,
    host: process.env.EMAIL_HOST || baseDefaults.email.host,
    port: numEnv(process.env.EMAIL_PORT, baseDefaults.email.port),
    secure: boolEnv(process.env.EMAIL_SECURE, baseDefaults.email.secure),
    user: process.env.EMAIL_USER || baseDefaults.email.user,
    password: process.env.EMAIL_PASSWORD || baseDefaults.email.password,
    from: process.env.EMAIL_FROM || baseDefaults.email.from,
    pool: boolEnv(process.env.EMAIL_POOL, baseDefaults.email.pool),
    maxConnections: numEnv(
      process.env.EMAIL_MAX_CONNECTIONS,
      baseDefaults.email.maxConnections,
    ),
    maxMessages: numEnv(
      process.env.EMAIL_MAX_MESSAGES,
      baseDefaults.email.maxMessages,
    ),
    connectionTimeout: numEnv(
      process.env.EMAIL_CONNECTION_TIMEOUT,
      baseDefaults.email.connectionTimeout,
    ),
    greetingTimeout: numEnv(
      process.env.EMAIL_GREETING_TIMEOUT,
      baseDefaults.email.greetingTimeout,
    ),
    socketTimeout: numEnv(
      process.env.EMAIL_SOCKET_TIMEOUT,
      baseDefaults.email.socketTimeout,
    ),
    tls: {
      rejectUnauthorized: boolEnv(
        process.env.EMAIL_REJECT_UNAUTHORIZED,
        baseDefaults.email.tls.rejectUnauthorized,
      ),
    },
    companyName:
      process.env.COMPANY_NAME || baseDefaults.email.companyName,
    supportEmail:
      process.env.SUPPORT_EMAIL || baseDefaults.email.supportEmail,
  },
  sms: {
    ...baseDefaults.sms,
    baseUrl: process.env.SMS_API_URL || baseDefaults.sms.baseUrl,
    apiKey: process.env.SMS_API_KEY || baseDefaults.sms.apiKey,
    senderId: process.env.SMS_SENDER_ID || baseDefaults.sms.senderId,
    timeout: numEnv(process.env.SMS_TIMEOUT, baseDefaults.sms.timeout),
  },
  cors: {
    ...baseDefaults.cors,
    origin: process.env.CORS_ORIGIN || baseDefaults.cors?.origin,
  },
  // JWT is exposed both as the nested `jwt` block (defaults) and these flattened
  // fields, which are what jwt.config.ts and the rest of the app read.
  JWT_SECRET: process.env.JWT_SECRET || jwtDefaults.secret,
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || jwtDefaults.refreshSecret,
  JWT_ACCESS_TOKEN_EXPIRY: process.env.JWT_ACCESS_TOKEN_EXPIRY || jwtDefaults.expiresIn,
  JWT_REFRESH_TOKEN_EXPIRY: process.env.JWT_REFRESH_TOKEN_EXPIRY || jwtDefaults.refreshExpiresIn,
  JWT_ISSUER: process.env.JWT_ISSUER || jwtDefaults.issuer,
  JWT_AUDIENCE: process.env.JWT_AUDIENCE || jwtDefaults.audience,
  logging: buildLogging(baseDefaults.logging),
  approval:
    process.env.APPROVAL_ENABLED === undefined
      ? baseDefaults.approval
      : { enabled: process.env.APPROVAL_ENABLED === 'true' },
  monitoring: {
    enabled: boolEnv(process.env.MONITORING_ENABLED, baseDefaults.monitoring?.enabled ?? false),
  },
  newRelic: buildNewRelic(baseDefaults.newRelic),
  cassandra: baseDefaults.cassandra ? buildCassandra(baseDefaults.cassandra) : undefined,
};

// ---------------------------------------------------------------------------
// 5. Validate once, then freeze and export
// ---------------------------------------------------------------------------
assertValidConfig(resolved);

export const config = deepFreeze(resolved);

// Backward-compatible default export
export default {
  loadEnvironment: async () => config,
  getCurrentEnvironment: () => config,
  currentEnv: config,
};
