import { z } from 'zod';

const positiveIntFromString = (message: string) =>
  z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : undefined))
    .refine((val) => val === undefined || (!isNaN(val) && val > 0), { message });

/**
 * Standard list query pagination — accepts `per_page` (preferred) or legacy `limit`.
 */
export const paginationQueryFields = {
  page: positiveIntFromString('Page must be a positive number'),
  per_page: positiveIntFromString('Per page must be a positive number'),
  limit: positiveIntFromString('Limit must be a positive number'),
};

export function withPaginationQuery<T extends z.ZodRawShape>(shape: T) {
  return z
    .object({
      ...shape,
      ...paginationQueryFields,
    })
    .transform((query) => {
      const { limit, per_page, page, ...rest } = query as {
        page?: number;
        per_page?: number;
        limit?: number;
      } & Record<string, unknown>;

      return {
        ...rest,
        page: page ?? 1,
        per_page: per_page ?? limit ?? 10,
      };
    });
}
