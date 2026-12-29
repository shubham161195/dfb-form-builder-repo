
import { z } from 'zod';
import { withPaginationQuery } from './pagination.schema';

/**
 * Schema for creating a shiftRoster
 */
export const createShiftRosterSchema = z.object({
  body: z.object({


    'staff_name': z.string({ error: 'staff_name is required' }).min(1, 'staff_name cannot be empty').trim(),



    'shift_day': z.string({ error: 'shift_day is required' }).min(1, 'shift_day cannot be empty').trim(),



    'shift_date': z.string({ error: 'shift_date is required' }).min(1, 'shift_date cannot be empty').trim(),



    'start_time': z.string({ error: 'start_time is required' }).min(1, 'start_time cannot be empty').trim(),



    'end_time': z.string({ error: 'end_time is required' }).min(1, 'end_time cannot be empty').trim(),



    'store_name': z.string({ error: 'store_name is required' }).min(1, 'store_name cannot be empty').trim(),


    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional()
      .default('active'),
  }),
});

/**
 * Schema for updating a shiftRoster
 */
export const updateShiftRosterSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'ShiftRoster ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'ShiftRoster ID must be a valid number',
      }),
  }),
  body: z.object({


    'staff_name': z.string().trim().optional().nullable(),



    'shift_day': z.string().trim().optional().nullable(),



    'shift_date': z.string().trim().optional().nullable(),



    'start_time': z.string().trim().optional().nullable(),



    'end_time': z.string().trim().optional().nullable(),



    'store_name': z.string().trim().optional().nullable(),


    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional(),
  }),
});

/**
 * Schema for getting a shiftRoster by ID
 */
export const getShiftRosterByIdSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'ShiftRoster ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'ShiftRoster ID must be a valid number',
      }),
  }),
});

/**
 * Schema for deleting a shiftRoster
 */
export const deleteShiftRosterSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'ShiftRoster ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'ShiftRoster ID must be a valid number',
      }),
  }),
});

/**
 * Schema for listing shiftRosters
 */
export const listShiftRostersSchema = z.object({
  query: withPaginationQuery({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'staff_name', 'shift_day', 'shift_date', 'start_time', 'end_time', 'store_name', 'created_at', 'updated_at'], {
        error: 'Invalid sort field',
      })
      .optional()
      .default('staff_name'),
    sort_order: z
      .enum(['ASC', 'DESC'], {
        error: 'Sort order must be ASC or DESC',
      })
      .optional()
      .default('ASC'),
  }),
});

/**
 * Schema for exporting shiftRosters to Excel
 */
export const exportShiftRostersSchema = z.object({
  query: z.object({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'staff_name', 'shift_day', 'shift_date', 'start_time', 'end_time', 'store_name', 'created_at', 'updated_at'], {
        error: 'Invalid sort field',
      })
      .optional()
      .default('staff_name'),
    sort_order: z
      .enum(['ASC', 'DESC'], {
        error: 'Sort order must be ASC or DESC',
      })
      .optional()
      .default('ASC'),
  }),
});


/**
 * Schema for shiftRoster import template download
 */
export const importShiftRosterTemplateSchema = z.object({
  query: z.object({
    format: z.enum(['csv', 'xlsx']).optional().default('csv'),
  }),
});
