
import { z } from 'zod';
import { withPaginationQuery } from './pagination.schema';

/**
 * Schema for creating a pricePlan
 */
export const createPricePlanSchema = z.object({
  body: z.object({


    'sku_name': z.string({ error: 'sku_name is required' }).min(1, 'sku_name cannot be empty').trim(),



    'cluster_name': z.string({ error: 'cluster_name is required' }).min(1, 'cluster_name cannot be empty').trim(),



    'base_price': z.coerce.number({ error: 'base_price is required' }),



    'channel': z.string({ error: 'channel is required' }).min(1, 'channel cannot be empty').trim(),



    'region': z.string({ error: 'region is required' }).min(1, 'region cannot be empty').trim(),



    'store_name': z.string({ error: 'store_name is required' }).min(1, 'store_name cannot be empty').trim(),



    'promo_price': z.coerce.number({ error: 'promo_price is required' }),



    'start_date': z.string({ error: 'start_date is required' }).min(1, 'start_date cannot be empty').trim(),



    'end_date': z.string({ error: 'end_date is required' }).min(1, 'end_date cannot be empty').trim(),


    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional()
      .default('active'),
  }),
});

/**
 * Schema for updating a pricePlan
 */
export const updatePricePlanSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'PricePlan ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'PricePlan ID must be a valid number',
      }),
  }),
  body: z.object({


    'sku_name': z.string().trim().optional().nullable(),



    'cluster_name': z.string().trim().optional().nullable(),



    'base_price': z.coerce.number().optional().nullable(),



    'channel': z.string().trim().optional().nullable(),



    'region': z.string().trim().optional().nullable(),



    'store_name': z.string().trim().optional().nullable(),



    'promo_price': z.coerce.number().optional().nullable(),



    'start_date': z.string().trim().optional().nullable(),



    'end_date': z.string().trim().optional().nullable(),


    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional(),
  }),
});

/**
 * Schema for getting a pricePlan by ID
 */
export const getPricePlanByIdSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'PricePlan ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'PricePlan ID must be a valid number',
      }),
  }),
});

/**
 * Schema for deleting a pricePlan
 */
export const deletePricePlanSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'PricePlan ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'PricePlan ID must be a valid number',
      }),
  }),
});

/**
 * Schema for listing pricePlans
 */
export const listPricePlansSchema = z.object({
  query: withPaginationQuery({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'sku_name', 'cluster_name', 'base_price', 'channel', 'region', 'store_name', 'promo_price', 'start_date', 'end_date', 'created_at', 'updated_at'], {
        error: 'Invalid sort field',
      })
      .optional()
      .default('sku_name'),
    sort_order: z
      .enum(['ASC', 'DESC'], {
        error: 'Sort order must be ASC or DESC',
      })
      .optional()
      .default('ASC'),
  }),
});

/**
 * Schema for exporting pricePlans to Excel
 */
export const exportPricePlansSchema = z.object({
  query: z.object({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'sku_name', 'cluster_name', 'base_price', 'channel', 'region', 'store_name', 'promo_price', 'start_date', 'end_date', 'created_at', 'updated_at'], {
        error: 'Invalid sort field',
      })
      .optional()
      .default('sku_name'),
    sort_order: z
      .enum(['ASC', 'DESC'], {
        error: 'Sort order must be ASC or DESC',
      })
      .optional()
      .default('ASC'),
  }),
});


/**
 * Schema for pricePlan import template download
 */
export const importPricePlanTemplateSchema = z.object({
  query: z.object({
    format: z.enum(['csv', 'xlsx']).optional().default('csv'),
  }),
});
