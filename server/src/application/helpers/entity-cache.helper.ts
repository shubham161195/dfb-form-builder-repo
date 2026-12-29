import { CacheTTL } from '@constants/cache.constants';
import { logger } from '@config/logger';
import redisService from '@helpers/redis.helper';

/**
 * Read a cached entity payload from Redis with fail-open logging.
 *
 * @param key
 * @param entityLabel
 * @returns cached value or null
 */
export async function getEntityCache<T>(key: string, entityLabel: string): Promise<T | null> {
  if (!redisService.isReady()) {
    return null;
  }

  try {
    return await redisService.get<T>(key);
  } catch (error) {
    logger.warn({ error, key }, `${entityLabel} cache read failed`);
    return null;
  }
}

/**
 * Store an entity payload in Redis with fail-open logging.
 *
 * @param key
 * @param value
 * @param entityLabel
 * @param ttl
 */
export async function setEntityCache<T extends string | number | object>(
  key: string,
  value: T,
  entityLabel: string,
  ttl: number = CacheTTL.MEDIUM
): Promise<void> {
  if (!redisService.isReady()) {
    return;
  }

  try {
    await redisService.set(key, value, ttl);
  } catch (error) {
    logger.warn({ error, key }, `${entityLabel} cache write failed`);
  }
}

/**
 * Delete all cache keys matching an entity invalidation pattern.
 *
 * @param allPattern
 * @param entityLabel
 */
export async function invalidateEntityCache(allPattern: string, entityLabel: string): Promise<void> {
  if (!redisService.isReady()) {
    return;
  }

  try {
    const deleted = await redisService.deleteByPattern(allPattern);
    if (deleted > 0) {
      logger.info(`${entityLabel} cache invalidated: ${deleted} key(s)`);
    }
  } catch (error) {
    logger.warn({ error }, `${entityLabel} cache invalidation failed`);
  }
}

/**
 * Serialize list-query options into a stable Redis cache key.
 *
 * @param options
 * @returns JSON cache key string
 */
export function buildListCacheKey(options: Record<string, unknown>): string {
  return JSON.stringify(options);
}
