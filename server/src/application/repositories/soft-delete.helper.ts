/**
 * Soft Delete Helpers
 * Shared filters and update payloads for models using deleted_at.
 */

import { unixTimestamp } from '@application/helpers/date.helper';

/** Prisma where clause to exclude soft-deleted records */
export const notDeletedFilter = {
  deletedAt: null,
} as const;

/** Merge soft-delete exclusion into an existing where clause */
export function withNotDeleted<T extends Record<string, unknown>>(
  where: T = {} as T
): T & typeof notDeletedFilter {
  return { ...where, ...notDeletedFilter };
}

/** Data payload for soft-deleting a record (Unix seconds). */
export function softDeleteData(): { deletedAt: number } {
  return { deletedAt: unixTimestamp() };
}

/** Check whether a record is soft-deleted */
export function isSoftDeleted(record: { deletedAt?: number | null }): boolean {
  return record.deletedAt != null;
}
