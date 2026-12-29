
import { z } from 'zod';
import { withPaginationQuery } from './pagination.schema';

/**
 * Schema for creating a stockOrder
 */
export const createStockOrderSchema = z.object({
  body: z.object({


    'order_id': z.string({ error: 'order_id is required' }).min(1, 'order_id cannot be empty').trim(),



    'store_name': z.string({ error: 'store_name is required' }).min(1, 'store_name cannot be empty').trim(),



    'item_name': z.string({ error: 'item_name is required' }).min(1, 'item_name cannot be empty').trim(),



    'quantity': z.coerce.number({ error: 'quantity is required' }),



    'item_price': z.coerce.number({ error: 'item_price is required' }),



    'order_status': z.string({ error: 'order_status is required' }).min(1, 'order_status cannot be empty').trim(),



    'payment_method': z.string({ error: 'payment_method is required' }).min(1, 'payment_method cannot be empty').trim(),



    'reorder_level': z.coerce.number({ error: 'reorder_level is required' }),



    'expiry_date': z.string({ error: 'expiry_date is required' }).min(1, 'expiry_date cannot be empty').trim(),


    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional()
      .default('active'),
  }),
});

/**
 * Schema for updating a stockOrder
 */
export const updateStockOrderSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'StockOrder ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'StockOrder ID must be a valid number',
      }),
  }),
  body: z.object({


    'order_id': z.string().trim().optional().nullable(),



    'store_name': z.string().trim().optional().nullable(),



    'item_name': z.string().trim().optional().nullable(),



    'quantity': z.coerce.number().optional().nullable(),



    'item_price': z.coerce.number().optional().nullable(),



    'order_status': z.string().trim().optional().nullable(),



    'payment_method': z.string().trim().optional().nullable(),



    'reorder_level': z.coerce.number().optional().nullable(),



    'expiry_date': z.string().trim().optional().nullable(),


    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional(),
  }),
});

/**
 * Schema for getting a stockOrder by ID
 */
export const getStockOrderByIdSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'StockOrder ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'StockOrder ID must be a valid number',
      }),
  }),
});

/**
 * Schema for deleting a stockOrder
 */
export const deleteStockOrderSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'StockOrder ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'StockOrder ID must be a valid number',
      }),
  }),
});

/**
 * Schema for listing stockOrders
 */
export const listStockOrdersSchema = z.object({
  query: withPaginationQuery({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'order_id', 'store_name', 'item_name', 'quantity', 'item_price', 'order_status', 'payment_method', 'reorder_level', 'expiry_date', 'created_at', 'updated_at'], {
        error: 'Invalid sort field',
      })
      .optional()
      .default('order_id'),
    sort_order: z
      .enum(['ASC', 'DESC'], {
        error: 'Sort order must be ASC or DESC',
      })
      .optional()
      .default('ASC'),
  }),
});

/**
 * Schema for exporting stockOrders to Excel
 */
export const exportStockOrdersSchema = z.object({
  query: z.object({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'order_id', 'store_name', 'item_name', 'quantity', 'item_price', 'order_status', 'payment_method', 'reorder_level', 'expiry_date', 'created_at', 'updated_at'], {
        error: 'Invalid sort field',
      })
      .optional()
      .default('order_id'),
    sort_order: z
      .enum(['ASC', 'DESC'], {
        error: 'Sort order must be ASC or DESC',
      })
      .optional()
      .default('ASC'),
  }),
});


/**
 * Schema for stockOrder import template download
 */
export const importStockOrderTemplateSchema = z.object({
  query: z.object({
    format: z.enum(['csv', 'xlsx']).optional().default('csv'),
  }),
});
