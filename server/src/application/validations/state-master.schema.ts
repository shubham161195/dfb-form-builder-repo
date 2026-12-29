
import { z } from 'zod';
import { withPaginationQuery } from './pagination.schema';

/**
 * Schema for creating a state
 */
export const createStateSchema = z.object({
  body: z.object({

    state_name: z.string({ error: 'state_name is required' }).min(1, 'state_name cannot be empty').trim(),

    state_code: z.string({ error: 'state_code is required' }).min(1, 'state_code cannot be empty').trim().transform((val) => val.toUpperCase()),

    gst_state_code: z.string({ error: 'gst_state_code is required' }).min(1, 'gst_state_code cannot be empty').trim().transform((val) => val.toUpperCase()),

    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional()
      .default('active'),
  }),
});

/**
 * Schema for updating a state
 */
export const updateStateSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'State ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'State ID must be a valid number',
      }),
  }),
  body: z.object({

    state_name: z.string().trim().optional().nullable(),

    state_code: z.string().trim().transform((val) => val.toUpperCase()).optional().nullable(),

    gst_state_code: z.string().trim().transform((val) => val.toUpperCase()).optional().nullable(),

    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional(),
  }),
});

/**
 * Schema for getting a state by ID
 */
export const getStateByIdSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'State ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'State ID must be a valid number',
      }),
  }),
});

/**
 * Schema for deleting a state
 */
export const deleteStateSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'State ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'State ID must be a valid number',
      }),
  }),
});

/**
 * Schema for listing states
 */
export const listStatesSchema = z.object({
  query: withPaginationQuery({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'state_name', 'state_code', 'gst_state_code', 'created_at', 'updated_at'], {
        error: 'Invalid sort field',
      })
      .optional()
      .default('state_name'),
    sort_order: z
      .enum(['ASC', 'DESC'], {
        error: 'Sort order must be ASC or DESC',
      })
      .optional()
      .default('ASC'),
  }),
});

/**
 * Schema for exporting states to Excel
 */
export const exportStatesSchema = z.object({
  query: z.object({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'state_name', 'state_code', 'gst_state_code', 'created_at', 'updated_at'], {
        error: 'Invalid sort field',
      })
      .optional()
      .default('state_name'),
    sort_order: z
      .enum(['ASC', 'DESC'], {
        error: 'Sort order must be ASC or DESC',
      })
      .optional()
      .default('ASC'),
  }),
});

export const importStateTemplateSchema = z.object({
  query: z.object({
    format: z.enum(['csv', 'xlsx']).optional().default('csv'),
  }),
});

