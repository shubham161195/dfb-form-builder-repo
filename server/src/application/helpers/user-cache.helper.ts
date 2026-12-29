import { CacheKeys } from '@constants/cache.constants';
import {
  buildListCacheKey,
  getEntityCache,
  invalidateEntityCache,
  setEntityCache,
} from '@application/helpers/entity-cache.helper';

const ENTITY_LABEL = 'User';

/**
 * Read a cached user list or entity payload from Redis.
 *
 * @param key
 * @returns cached value or null
 */
export async function getUserCache<T>(key: string): Promise<T | null> {
  return getEntityCache<T>(key, ENTITY_LABEL);
}

/**
 * Store a user cache entry in Redis.
 *
 * @param key
 * @param value
 * @param ttl
 */
export async function setUserCache<T extends string | number | object>(
  key: string,
  value: T,
  ttl?: number
): Promise<void> {
  return setEntityCache(key, value, ENTITY_LABEL, ttl);
}

/**
 * Invalidate all user cache keys matching the entity pattern.
 */
export async function invalidateUserCache(): Promise<void> {
  return invalidateEntityCache(CacheKeys.userEntityAllPattern(), ENTITY_LABEL);
}

/**
 * Build a stable cache key for scoped user list queries.
 *
 * @param options
 * @returns serialized cache key
 */
export function buildUserListCacheKey(options: {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  sortBy?: string;
  sortOrder?: string;
  userId: number;
  accessScope: 'all' | 'scoped';
}): string {
  return buildListCacheKey({
    page: options.page ?? 1,
    limit: options.limit ?? 10,
    search: options.search ?? '',
    status: options.status ?? null,
    sortBy: options.sortBy ?? 'name',
    sortOrder: options.sortOrder ?? 'ASC',
    userId: options.userId,
    accessScope: options.accessScope,
  });
}
