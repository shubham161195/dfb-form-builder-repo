/**
 * Configuration schema & boot-time validation.
 *
 * The application config is assembled in `src/config.ts` by merging environment
 * variables over per-environment defaults. This module validates that fully
 * resolved object once, at startup, so a misconfigured deployment fails fast
 * with an aggregated, human-readable report instead of surfacing as a confusing
 * runtime error deep in a request.
 */

import { z } from 'zod';

/** Matches the `<env:VAR>` placeholders used as defaults in `src/environment/*`. */
const PLACEHOLDER = /^<env:.+>$/;

/**
 * HS256 derives a 256-bit MAC key from the secret, so anything shorter than
 * 32 characters materially weakens it. Enforced in production only.
 */
const MIN_JWT_SECRET_LENGTH = 32;

/**
 * Built-in placeholder secrets that ship in the source tree. They must never
 * sign real tokens — a deployment that still carries one is trivially forgeable.
 */
const KNOWN_WEAK_JWT_SECRETS = new Set([
  'your-super-secret-jwt-key-change-in-production',
  'your-super-secret-refresh-key-change-in-production',
]);

/** A required string that is neither empty nor an unresolved `<env:…>` placeholder. */
const requiredStr = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required`)
    .refine((v) => !PLACEHOLDER.test(v), {
      message: `${label} is still the '<env:…>' placeholder — set its environment variable`,
    });

/**
 * Schema for the resolved application configuration. Only the fields that must
 * always be correct are constrained; optional feature blocks (S3 credentials,
 * New Relic keys) are left permissive via `.passthrough()` so disabled features
 * carrying placeholder defaults do not fail an otherwise-valid boot.
 */
export const configSchema = z
  .object({
    env: z.string().min(1),
    port: z.number().int().positive('port must be a positive integer'),
    apiPrefix: z.string().startsWith('/', 'apiPrefix must start with "/"'),
    encrypt_decrypt_key: z
      .string()
      .length(62, 'ENCRYPT_DECRYPT_KEY must be exactly 62 characters (base62 charset)'),
    database: z
      .object({
        driver: z.enum(['postgres', 'mysql', 'sqlite', 'mssql']),
        host: requiredStr('database.host (DB_HOST)'),
        port: z.number().int().positive('database.port must be a positive integer'),
        name: requiredStr('database.name (DB_NAME)'),
        username: requiredStr('database.username (DB_USERNAME)'),
        password: z.string(),
      })
      .passthrough(),
    JWT_SECRET: z.string().min(1).optional(),
    JWT_REFRESH_SECRET: z.string().min(1).optional(),
    cors: z
      .object({ origin: z.union([z.string(), z.array(z.string())]) })
      .passthrough(),
    monitoring: z.object({ enabled: z.boolean() }).passthrough(),
    newRelic: z.object({ enabled: z.boolean() }).passthrough(),
    cassandra: z
      .object({
        enabled: z.boolean(),
        contactPoints: z.string().min(1, 'cassandra.contactPoints is required when configured'),
        keyspace: z.string().min(1),
        localDataCenter: z.string().min(1),
        port: z.number().int().positive(),
        connectTimeout: z.number().int().nonnegative(),
      })
      .passthrough()
      .optional(),
  })
  .passthrough()
  .superRefine((cfg, ctx) => {
    // Production must use strong, explicitly-configured JWT secrets. Crucially,
    // an unset env var resolves to the `<env:…>` placeholder (see src/config.ts),
    // which is truthy — so a bare presence check would silently pass. We treat
    // the placeholder as "missing" and additionally reject the built-in default
    // secrets, secrets too short to resist brute force, and reused secrets.
    if (cfg.env !== 'production' && cfg.env !== 'staging' && cfg.env !== 'uat') {
      return;
    }

    for (const name of ['JWT_SECRET', 'JWT_REFRESH_SECRET'] as const) {
      const value = cfg[name];

      if (!value || PLACEHOLDER.test(value)) {
        ctx.addIssue({
          code: 'custom',
          message: `${name} must be set in production`,
          path: [name],
        });
        continue;
      }

      if (KNOWN_WEAK_JWT_SECRETS.has(value)) {
        ctx.addIssue({
          code: 'custom',
          message: `${name} must not use the built-in default secret`,
          path: [name],
        });
      }

      if (value.length < MIN_JWT_SECRET_LENGTH) {
        ctx.addIssue({
          code: 'custom',
          message: `${name} must be at least ${MIN_JWT_SECRET_LENGTH} characters in production`,
          path: [name],
        });
      }
    }

    if (cfg.JWT_SECRET && cfg.JWT_REFRESH_SECRET && cfg.JWT_SECRET === cfg.JWT_REFRESH_SECRET) {
      ctx.addIssue({
        code: 'custom',
        message: 'JWT_SECRET and JWT_REFRESH_SECRET must be different values',
        path: ['JWT_REFRESH_SECRET'],
      });
    }
  });

/**
 * Validate the resolved configuration and abort the process with a clear,
 * aggregated report if it is invalid. Called once during boot in `src/config.ts`.
 *
 * The parsed result is intentionally discarded — validation runs purely for its
 * side effect so no config field is accidentally stripped by schema pruning.
 */
export function assertValidConfig(cfg: unknown): void {
  const result = configSchema.safeParse(cfg);
  if (result.success) {
    return;
  }

  const issues = result.error.issues
    .map((issue) => `  • ${issue.path.join('.') || '(root)'}: ${issue.message}`)
    .join('\n');

  // Logger is not yet initialized at this point in boot, so console is used.
  // eslint-disable-next-line no-console
  console.error(`\n✗ Invalid application configuration:\n${issues}\n`);
  process.exit(1);
}
