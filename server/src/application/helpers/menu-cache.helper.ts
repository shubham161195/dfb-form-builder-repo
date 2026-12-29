import { CacheKeys } from '@constants/cache.constants';
import {
  buildListCacheKey,
  getEntityCache,
  invalidateEntityCache,
  setEntityCache,
} from '@application/helpers/entity-cache.helper';

const ENTITY_LABEL = 'Menu';

/**
 * Read a cached menu list or entity payload from Redis.
 *
 * @param key
 * @returns cached value or null
 */
export async function getMenuCache<T>(key: string): Promise<T | null> {
  return getEntityCache<T>(key, ENTITY_LABEL);
}

/**
 * Store a menu cache entry in Redis.
 *
 * @param key
 * @param value
 * @param ttl
 */
export async function setMenuCache<T extends string | number | object>(
  key: string,
  value: T,
  ttl?: number
): Promise<void> {
  return setEntityCache(key, value, ENTITY_LABEL, ttl);
}

/**
 * Invalidate all menu cache keys matching the entity pattern.
 */
export async function invalidateMenuCache(): Promise<void> {
  return invalidateEntityCache(CacheKeys.menuAllPattern(), ENTITY_LABEL);
}

/**
 * Build a stable cache key for paginated menu list queries.
 *
 * @param options
 * @returns serialized cache key
 */
export function buildMenuListCacheKey(options: {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: boolean;
  parentId?: number | null;
  sortBy?: string;
  sortOrder?: string;
}): string {
  return buildListCacheKey({
    page: options.page ?? 1,
    limit: options.limit ?? 10,
    search: options.search ?? '',
    isActive: options.isActive ?? null,
    parentId: options.parentId ?? null,
    sortBy: options.sortBy ?? 'sort_order',
    sortOrder: options.sortOrder ?? 'ASC',
  });
}

