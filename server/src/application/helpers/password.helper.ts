/**
 * Password hashing helper.
 *
 * Centralizes all bcrypt usage so the work factor (cost) is defined in exactly
 * one place instead of being a magic number duplicated across services, approval
 * handlers, and seeders. Raising the cost here transparently strengthens every
 * new hash in the application.
 */

import bcrypt from 'bcryptjs';
import { logger } from '@config/logger';

/**
 * bcrypt cost (work factor). Default 12 follows the current OWASP Password
 * Storage guidance (>= 10, 12 recommended for 2024+ hardware). Overridable via
 * `BCRYPT_COST` for environments that need to trade latency for strength, and
 * clamped to a sane range so a misconfiguration can neither weaken hashing to a
 * brute-forceable factor nor stall the event loop for seconds per hash.
 */
const DEFAULT_BCRYPT_COST = 12;
const MIN_BCRYPT_COST = 10;
const MAX_BCRYPT_COST = 15;

const resolveCost = (): number => {
  const raw = process.env.BCRYPT_COST;
  if (raw === undefined) {
    return DEFAULT_BCRYPT_COST;
  }

  const parsed = Number.parseInt(raw, 10);
  if (!Number.isInteger(parsed) || parsed < MIN_BCRYPT_COST || parsed > MAX_BCRYPT_COST) {
    logger.warn(
      { BCRYPT_COST: raw },
      `Invalid BCRYPT_COST; must be an integer in [${MIN_BCRYPT_COST}, ${MAX_BCRYPT_COST}]. ` +
        `Falling back to ${DEFAULT_BCRYPT_COST}.`
    );
    return DEFAULT_BCRYPT_COST;
  }

  return parsed;
};

/** Resolved once at module load — the cost does not change at runtime. */
export const BCRYPT_COST = resolveCost();

/**
 * A throwaway bcrypt hash, computed once at load. Used to run a real password
 * comparison when no stored hash is available (unknown user / account without a
 * password) so login response timing does not betray whether an account exists
 * — a timing-based user-enumeration defense. It is not a secret and never
 * matches any real password.
 */
export const DUMMY_PASSWORD_HASH = bcrypt.hashSync(
  'not-a-real-password-timing-equalizer',
  BCRYPT_COST
);

/**
 * Hash a plaintext password with bcrypt at the configured work factor.
 */
export const hashPassword = (plainPassword: string): Promise<string> =>
  bcrypt.hash(plainPassword, BCRYPT_COST);

/**
 * Verify a plaintext password against a stored bcrypt hash. Returns `false`
 * (never throws) for a malformed/empty hash so callers can treat it as a plain
 * auth failure rather than a 500.
 */
export const comparePassword = async (
  plainPassword: string,
  hashedPassword: string
): Promise<boolean> => {
  if (!hashedPassword) {
    return false;
  }
  return bcrypt.compare(plainPassword, hashedPassword);
};
