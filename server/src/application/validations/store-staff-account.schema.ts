
import { z } from 'zod';
import { withPaginationQuery } from './pagination.schema';

/**
 * Schema for creating a storeStaffAccount
 */
export const createStoreStaffAccountSchema = z.object({
  body: z.object({


    'staff_name': z.string({ error: 'staff_name is required' }).min(1, 'staff_name cannot be empty').trim(),



    'user_id': z.string({ error: 'user_id is required' }).min(1, 'user_id cannot be empty').trim(),



    'role_name': z.string({ error: 'role_name is required' }).min(1, 'role_name cannot be empty').trim(),



    'store_name': z.string({ error: 'store_name is required' }).min(1, 'store_name cannot be empty').trim(),



    'phone': z.string({ error: 'phone is required' }).min(1, 'phone cannot be empty').trim(),


    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional()
      .default('active'),
  }),
});

/**
 * Schema for updating a storeStaffAccount
 */
export const updateStoreStaffAccountSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'StoreStaffAccount ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'StoreStaffAccount ID must be a valid number',
      }),
  }),
  body: z.object({


    'staff_name': z.string().trim().optional().nullable(),



    'user_id': z.string().trim().optional().nullable(),



    'role_name': z.string().trim().optional().nullable(),



    'store_name': z.string().trim().optional().nullable(),



    'phone': z.string().trim().optional().nullable(),


    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional(),
  }),
});

/**
 * Schema for getting a storeStaffAccount by ID
 */
export const getStoreStaffAccountByIdSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'StoreStaffAccount ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'StoreStaffAccount ID must be a valid number',
      }),
  }),
});

/**
 * Schema for deleting a storeStaffAccount
 */
export const deleteStoreStaffAccountSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'StoreStaffAccount ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'StoreStaffAccount ID must be a valid number',
      }),
  }),
});

/**
 * Schema for listing storeStaffAccounts
 */
export const listStoreStaffAccountsSchema = z.object({
  query: withPaginationQuery({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'staff_name', 'user_id', 'role_name', 'store_name', 'phone', 'created_at', 'updated_at'], {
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
 * Schema for exporting storeStaffAccounts to Excel
 */
export const exportStoreStaffAccountsSchema = z.object({
  query: z.object({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'staff_name', 'user_id', 'role_name', 'store_name', 'phone', 'created_at', 'updated_at'], {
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
 * Schema for storeStaffAccount import template download
 */
export const importStoreStaffAccountTemplateSchema = z.object({
  query: z.object({
    format: z.enum(['csv', 'xlsx']).optional().default('csv'),
  }),
});
