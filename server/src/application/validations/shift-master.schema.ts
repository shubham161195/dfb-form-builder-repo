
import { z } from 'zod';
import { withPaginationQuery } from './pagination.schema';

/**
 * Schema for creating a shift_master
 */
export const createShiftMasterSchema = z.object({
  body: z.object({

    name: z.string({ error: 'name is required' }).min(1, 'name cannot be empty').trim(),

    star_time: z.coerce.number({ error: 'star_time is required' }),

    end_time: z.coerce.number({ error: 'end_time is required' }),

    branch_id: z.coerce.number().optional().nullable(),

    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional()
      .default('active'),
  }),
});

/**
 * Schema for updating a shift_master
 */
export const updateShiftMasterSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'ShiftMaster ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'ShiftMaster ID must be a valid number',
      }),
  }),
  body: z.object({

    name: z.string().trim().optional().nullable(),

    star_time: z.coerce.number().optional().nullable(),

    end_time: z.coerce.number().optional().nullable(),

    branch_id: z.coerce.number().optional().nullable(),

    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional(),
  }),
});

/**
 * Schema for getting a shift_master by ID
 */
export const getShiftMasterByIdSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'ShiftMaster ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'ShiftMaster ID must be a valid number',
      }),
  }),
});

/**
 * Schema for deleting a shift_master
 */
export const deleteShiftMasterSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'ShiftMaster ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'ShiftMaster ID must be a valid number',
      }),
  }),
});

/**
 * Schema for listing shift_masters
 */
export const listShiftMastersSchema = z.object({
  query: withPaginationQuery({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'name', 'star_time', 'end_time', 'branch_id', 'created_at', 'updated_at'], {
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
 * Schema for exporting shift_masters to Excel
 */
export const exportShiftMastersSchema = z.object({
  query: z.object({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'name', 'star_time', 'end_time', 'branch_id', 'created_at', 'updated_at'], {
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
 * Schema for shift_master import template download
 */
export const importShiftMasterTemplateSchema = z.object({
  query: z.object({
    format: z.enum(['csv', 'xlsx']).optional().default('csv'),
  }),
});
