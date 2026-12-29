
import { z } from 'zod';
import { withPaginationQuery } from './pagination.schema';

/**
 * Schema for creating a ro_types
 */
export const createRoTypesSchema = z.object({
  body: z.object({

    name: z.string({ error: 'name is required' }).min(1, 'name cannot be empty').trim(),

    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional()
      .default('active'),
  }),
});

/**
 * Schema for updating a ro_types
 */
export const updateRoTypesSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'RoTypes ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'RoTypes ID must be a valid number',
      }),
  }),
  body: z.object({

    name: z.string().trim().optional().nullable(),

    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional(),
  }),
});

/**
 * Schema for getting a ro_types by ID
 */
export const getRoTypesByIdSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'RoTypes ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'RoTypes ID must be a valid number',
      }),
  }),
});

/**
 * Schema for deleting a ro_types
 */
export const deleteRoTypesSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'RoTypes ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'RoTypes ID must be a valid number',
      }),
  }),
});

/**
 * Schema for listing ro_types
 */
export const listRoTypesSchema = z.object({
  query: withPaginationQuery({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'name', 'created_at', 'updated_at'], {
        error: 'Invalid sort field',
      })
      .optional()
      .default('name'),
    sort_order: z
      .enum(['ASC', 'DESC'], {
        error: 'Sort order must be ASC or DESC',
      })
      .optional()
      .default('ASC'),
  }),
});

/**
 * Schema for exporting ro_types to Excel
 */
export const exportRoTypesSchema = z.object({
  query: z.object({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'name', 'created_at', 'updated_at'], {
        error: 'Invalid sort field',
      })
      .optional()
      .default('name'),
    sort_order: z
      .enum(['ASC', 'DESC'], {
        error: 'Sort order must be ASC or DESC',
      })
      .optional()
      .default('ASC'),
  }),
});


/**
 * Schema for ro_types import template download
 */
export const importRoTypesTemplateSchema = z.object({
  query: z.object({
    format: z.enum(['csv', 'xlsx']).optional().default('csv'),
  }),
});
