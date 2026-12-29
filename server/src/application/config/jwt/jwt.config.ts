import { config } from '@/config';

/** Matches the unresolved `<env:VAR>` placeholders from src/environment/*. */
const PLACEHOLDER = /^<env:.+>$/;

/**
 * Dev-only fallback secrets. Production can never reach these: env.schema.ts
 * fails the boot when JWT_SECRET / JWT_REFRESH_SECRET are missing, still the
 * `<env:…>` placeholder, weak, or reused. These exist purely so local/dev can
 * run without wiring up env vars, and are deliberately labelled as insecure.
 */
const DEV_FALLBACK_SECRET = 'dev-only-insecure-jwt-secret-do-not-use-in-production';
const DEV_FALLBACK_REFRESH_SECRET = 'dev-only-insecure-jwt-refresh-secret-do-not-use-in-production';

/** Use the configured value only if it is real (present and not a placeholder). */
const resolveSecret = (value: string | undefined, devFallback: string): string =>
  value && !PLACEHOLDER.test(value) ? value : devFallback;

/**
 * JWT Configuration
 * Centralizes all JWT-related configuration settings
 */
export const jwtConfig = {
  // JWT Secret Key for signing tokens
  secret: resolveSecret(config.JWT_SECRET, DEV_FALLBACK_SECRET),

  // JWT Refresh Token Secret
  refreshSecret: resolveSecret(config.JWT_REFRESH_SECRET, DEV_FALLBACK_REFRESH_SECRET),

  // Token expiration times
  accessTokenExpiry: config.JWT_ACCESS_TOKEN_EXPIRY || '15m', // 15 minutes
  refreshTokenExpiry: config.JWT_REFRESH_TOKEN_EXPIRY || '7d', // 7 days

  // Token issuer
  issuer: config.JWT_ISSUER || 'node-architecture-app',

  // Token audience
  audience: config.JWT_AUDIENCE || 'node-architecture-users',

  // Algorithm
  algorithm: 'HS256' as const,
};

/**
 * JWT Token Types
 */
export enum TokenType {
  ACCESS = 'access',
  REFRESH = 'refresh',
}

/**
 * Validate JWT configuration
 * Ensures all required JWT config values are present
 */
export const validateJwtConfig = (): void => {
  if (jwtConfig.secret === DEV_FALLBACK_SECRET) {
    console.warn(
      '⚠️  WARNING: Using the insecure dev fallback JWT secret. Set JWT_SECRET in environment variables!'
    );
  }

  if (jwtConfig.refreshSecret === DEV_FALLBACK_REFRESH_SECRET) {
    console.warn(
      '⚠️  WARNING: Using the insecure dev fallback JWT refresh secret. Set JWT_REFRESH_SECRET in environment variables!'
    );
  }
};
