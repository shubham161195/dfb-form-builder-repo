
import { z } from 'zod';
import { withPaginationQuery } from './pagination.schema';

/**
 * Schema for creating a storeCluster
 */
export const createStoreClusterSchema = z.object({
  body: z.object({


    'cluster_name': z.string({ error: 'cluster_name is required' }).min(1, 'cluster_name cannot be empty').trim(),



    'cluster_id': z.string({ error: 'cluster_id is required' }).min(1, 'cluster_id cannot be empty').trim(),



    'store_name': z.string({ error: 'store_name is required' }).min(1, 'store_name cannot be empty').trim(),



    'pricing_group': z.string({ error: 'pricing_group is required' }).min(1, 'pricing_group cannot be empty').trim(),



    'menu_mapping': z.string({ error: 'menu_mapping is required' }).min(1, 'menu_mapping cannot be empty').trim(),



    'cluster_state': z.string({ error: 'cluster_state is required' }).min(1, 'cluster_state cannot be empty').trim(),


    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional()
      .default('active'),
  }),
});

/**
 * Schema for updating a storeCluster
 */
export const updateStoreClusterSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'StoreCluster ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'StoreCluster ID must be a valid number',
      }),
  }),
  body: z.object({


    'cluster_name': z.string().trim().optional().nullable(),



    'cluster_id': z.string().trim().optional().nullable(),



    'store_name': z.string().trim().optional().nullable(),



    'pricing_group': z.string().trim().optional().nullable(),



    'menu_mapping': z.string().trim().optional().nullable(),



    'cluster_state': z.string().trim().optional().nullable(),


    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional(),
  }),
});

/**
 * Schema for getting a storeCluster by ID
 */
export const getStoreClusterByIdSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'StoreCluster ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'StoreCluster ID must be a valid number',
      }),
  }),
});

/**
 * Schema for deleting a storeCluster
 */
export const deleteStoreClusterSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'StoreCluster ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'StoreCluster ID must be a valid number',
      }),
  }),
});

/**
 * Schema for listing storeClusters
 */
export const listStoreClustersSchema = z.object({
  query: withPaginationQuery({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'cluster_name', 'cluster_id', 'store_name', 'pricing_group', 'menu_mapping', 'cluster_state', 'created_at', 'updated_at'], {
        error: 'Invalid sort field',
      })
      .optional()
      .default('cluster_name'),
    sort_order: z
      .enum(['ASC', 'DESC'], {
        error: 'Sort order must be ASC or DESC',
      })
      .optional()
      .default('ASC'),
  }),
});

/**
 * Schema for exporting storeClusters to Excel
 */
export const exportStoreClustersSchema = z.object({
  query: z.object({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'cluster_name', 'cluster_id', 'store_name', 'pricing_group', 'menu_mapping', 'cluster_state', 'created_at', 'updated_at'], {
        error: 'Invalid sort field',
      })
      .optional()
      .default('cluster_name'),
    sort_order: z
      .enum(['ASC', 'DESC'], {
        error: 'Sort order must be ASC or DESC',
      })
      .optional()
      .default('ASC'),
  }),
});


/**
 * Schema for storeCluster import template download
 */
export const importStoreClusterTemplateSchema = z.object({
  query: z.object({
    format: z.enum(['csv', 'xlsx']).optional().default('csv'),
  }),
});
