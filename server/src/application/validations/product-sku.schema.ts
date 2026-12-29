
import { z } from 'zod';
import { withPaginationQuery } from './pagination.schema';

/**
 * Schema for creating a productSku
 */
export const createProductSkuSchema = z.object({
  body: z.object({


    'sku_name': z.string({ error: 'sku_name is required' }).min(1, 'sku_name cannot be empty').trim(),



    'sku_id': z.string({ error: 'sku_id is required' }).min(1, 'sku_id cannot be empty').trim(),



    'category': z.string({ error: 'category is required' }).min(1, 'category cannot be empty').trim(),



    'details': z.string({ error: 'details is required' }).min(1, 'details cannot be empty').trim(),



    'start_date': z.string({ error: 'start_date is required' }).min(1, 'start_date cannot be empty').trim(),



    'end_date': z.string({ error: 'end_date is required' }).min(1, 'end_date cannot be empty').trim(),



    'size_variant': z.string({ error: 'size_variant is required' }).min(1, 'size_variant cannot be empty').trim(),



    'recipe_name': z.string({ error: 'recipe_name is required' }).min(1, 'recipe_name cannot be empty').trim(),



    'base_price': z.coerce.number({ error: 'base_price is required' }),



    'store_availability': z.string({ error: 'store_availability is required' }).min(1, 'store_availability cannot be empty').trim(),


    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional()
      .default('active'),
  }),
});

/**
 * Schema for updating a productSku
 */
export const updateProductSkuSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'ProductSku ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'ProductSku ID must be a valid number',
      }),
  }),
  body: z.object({


    'sku_name': z.string().trim().optional().nullable(),



    'sku_id': z.string().trim().optional().nullable(),



    'category': z.string().trim().optional().nullable(),



    'details': z.string().trim().optional().nullable(),



    'start_date': z.string().trim().optional().nullable(),



    'end_date': z.string().trim().optional().nullable(),



    'size_variant': z.string().trim().optional().nullable(),



    'recipe_name': z.string().trim().optional().nullable(),



    'base_price': z.coerce.number().optional().nullable(),



    'store_availability': z.string().trim().optional().nullable(),


    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional(),
  }),
});

/**
 * Schema for getting a productSku by ID
 */
export const getProductSkuByIdSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'ProductSku ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'ProductSku ID must be a valid number',
      }),
  }),
});

/**
 * Schema for deleting a productSku
 */
export const deleteProductSkuSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'ProductSku ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'ProductSku ID must be a valid number',
      }),
  }),
});

/**
 * Schema for listing productSkus
 */
export const listProductSkusSchema = z.object({
  query: withPaginationQuery({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'sku_name', 'sku_id', 'category', 'details', 'start_date', 'end_date', 'size_variant', 'recipe_name', 'base_price', 'store_availability', 'created_at', 'updated_at'], {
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
 * Schema for exporting productSkus to Excel
 */
export const exportProductSkusSchema = z.object({
  query: z.object({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'sku_name', 'sku_id', 'category', 'details', 'start_date', 'end_date', 'size_variant', 'recipe_name', 'base_price', 'store_availability', 'created_at', 'updated_at'], {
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
 * Schema for productSku import template download
 */
export const importProductSkuTemplateSchema = z.object({
  query: z.object({
    format: z.enum(['csv', 'xlsx']).optional().default('csv'),
  }),
});
