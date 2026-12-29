import { CacheKeys } from '@constants/cache.constants';
import {
  buildListCacheKey,
  getEntityCache,
  invalidateEntityCache,
  setEntityCache,
} from '@application/helpers/entity-cache.helper';

const ENTITY_LABEL = 'Branch';

/**
 * Read a cached branch list or entity payload from Redis.
 *
 * @param key
 * @returns cached value or null
 */
export async function getBranchCache<T>(key: string): Promise<T | null> {
  return getEntityCache<T>(key, ENTITY_LABEL);
}

/**
 * Store a branch cache entry in Redis.
 *
 * @param key
 * @param value
 * @param ttl
 */
export async function setBranchCache<T extends string | number | object>(
  key: string,
  value: T,
  ttl?: number
): Promise<void> {
  return setEntityCache(key, value, ENTITY_LABEL, ttl);
}

/**
 * Invalidate all branch cache keys matching the entity pattern.
 */
export async function invalidateBranchCache(): Promise<void> {
  return invalidateEntityCache(CacheKeys.branchAllPattern(), ENTITY_LABEL);
}

/**
 * Build a stable cache key for scoped branch list queries.
 *
 * @param options
 * @returns serialized cache key
 */
export function buildBranchListCacheKey(options: {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  parentId?: number | null;
  stateId?: number;
  districtId?: number;
  cityId?: number;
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
    parentId: options.parentId ?? null,
    stateId: options.stateId ?? null,
    districtId: options.districtId ?? null,
    cityId: options.cityId ?? null,
    sortBy: options.sortBy ?? 'branch_name',
    sortOrder: options.sortOrder ?? 'ASC',
    userId: options.userId,
    accessScope: options.accessScope,
  });
}
