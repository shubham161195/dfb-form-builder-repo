
import { z } from 'zod';
import { withPaginationQuery } from './pagination.schema';

/**
 * Schema for creating a bosStore
 */
export const createBosStoreSchema = z.object({
  body: z.object({


    'store_name': z.string({ error: 'store_name is required' }).min(1, 'store_name cannot be empty').trim(),



    'store_id': z.string({ error: 'store_id is required' }).min(1, 'store_id cannot be empty').trim(),



    'delivery_enabled': z.string({ error: 'delivery_enabled is required' }).min(1, 'delivery_enabled cannot be empty').trim(),



    'kiosk_enabled': z.string({ error: 'kiosk_enabled is required' }).min(1, 'kiosk_enabled cannot be empty').trim(),



    'staff_count': z.coerce.number({ error: 'staff_count is required' }),



    'local_vendor': z.string({ error: 'local_vendor is required' }).min(1, 'local_vendor cannot be empty').trim(),



    'stock_alert': z.string({ error: 'stock_alert is required' }).min(1, 'stock_alert cannot be empty').trim(),


    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional()
      .default('active'),
  }),
});

/**
 * Schema for updating a bosStore
 */
export const updateBosStoreSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'BosStore ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'BosStore ID must be a valid number',
      }),
  }),
  body: z.object({


    'store_name': z.string().trim().optional().nullable(),



    'store_id': z.string().trim().optional().nullable(),



    'delivery_enabled': z.string().trim().optional().nullable(),



    'kiosk_enabled': z.string().trim().optional().nullable(),



    'staff_count': z.coerce.number().optional().nullable(),



    'local_vendor': z.string().trim().optional().nullable(),



    'stock_alert': z.string().trim().optional().nullable(),


    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional(),
  }),
});

/**
 * Schema for getting a bosStore by ID
 */
export const getBosStoreByIdSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'BosStore ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'BosStore ID must be a valid number',
      }),
  }),
});

/**
 * Schema for deleting a bosStore
 */
export const deleteBosStoreSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'BosStore ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'BosStore ID must be a valid number',
      }),
  }),
});

/**
 * Schema for listing bosStores
 */
export const listBosStoresSchema = z.object({
  query: withPaginationQuery({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'store_name', 'store_id', 'delivery_enabled', 'kiosk_enabled', 'staff_count', 'local_vendor', 'stock_alert', 'created_at', 'updated_at'], {
        error: 'Invalid sort field',
      })
      .optional()
      .default('store_name'),
    sort_order: z
      .enum(['ASC', 'DESC'], {
        error: 'Sort order must be ASC or DESC',
      })
      .optional()
      .default('ASC'),
  }),
});

/**
 * Schema for exporting bosStores to Excel
 */
export const exportBosStoresSchema = z.object({
  query: z.object({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'store_name', 'store_id', 'delivery_enabled', 'kiosk_enabled', 'staff_count', 'local_vendor', 'stock_alert', 'created_at', 'updated_at'], {
        error: 'Invalid sort field',
      })
      .optional()
      .default('store_name'),
    sort_order: z
      .enum(['ASC', 'DESC'], {
        error: 'Sort order must be ASC or DESC',
      })
      .optional()
      .default('ASC'),
  }),
});


/**
 * Schema for bosStore import template download
 */
export const importBosStoreTemplateSchema = z.object({
  query: z.object({
    format: z.enum(['csv', 'xlsx']).optional().default('csv'),
  }),
});
