import { CacheKeys } from '@constants/cache.constants';
import {
  buildListCacheKey,
  getEntityCache,
  invalidateEntityCache,
  setEntityCache,
} from '@application/helpers/entity-cache.helper';

const ENTITY_LABEL = 'Role';

/**
 * Read a cached role list or entity payload from Redis.
 *
 * @param key
 * @returns cached value or null
 */
export async function getRoleCache<T>(key: string): Promise<T | null> {
  return getEntityCache<T>(key, ENTITY_LABEL);
}

/**
 * Store a role cache entry in Redis.
 *
 * @param key
 * @param value
 * @param ttl
 */
export async function setRoleCache<T extends string | number | object>(
  key: string,
  value: T,
  ttl?: number
): Promise<void> {
  return setEntityCache(key, value, ENTITY_LABEL, ttl);
}

/**
 * Invalidate all role cache keys matching the entity pattern.
 */
export async function invalidateRoleCache(): Promise<void> {
  return invalidateEntityCache(CacheKeys.roleAllPattern(), ENTITY_LABEL);
}

/**
 * Build a stable cache key for paginated role list queries.
 *
 * @param options
 * @returns serialized cache key
 */
export function buildRoleListCacheKey(options: {
  page?: number;
  limit?: number;
  search?: string;
  status?: boolean;
  sortBy?: string;
  sortOrder?: string;
}): string {
  return buildListCacheKey({
    page: options.page ?? 1,
    limit: options.limit ?? 10,
    search: options.search ?? '',
    status: options.status ?? null,
    sortBy: options.sortBy ?? 'name',
    sortOrder: options.sortOrder ?? 'ASC',
  });
}
