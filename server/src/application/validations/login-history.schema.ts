
import { z } from 'zod';
import { withPaginationQuery } from './pagination.schema';

/**
 * Schema for listing login history (read-only, filterable).
 * Validates encrypted query params after decrypt middleware:
 * pagination plus optional user_id, status, and date range.
 */
export const listLoginHistorySchema = z.object({
  query: withPaginationQuery({
    user_id: z
      .string()
      .optional()
      .transform((val) => (val ? parseInt(val, 10) : undefined))
      .refine((val) => val === undefined || (!isNaN(val) && val > 0), {
        message: 'user_id must be a positive number',
      }),
    status: z.enum(['success', 'failed']).optional(),
    from: z.string().datetime({ offset: true }).optional(),
    to: z.string().datetime({ offset: true }).optional(),
  }),
});
