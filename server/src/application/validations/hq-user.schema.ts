
import { z } from 'zod';
import { withPaginationQuery } from './pagination.schema';

/**
 * Schema for creating a hqUser
 */
export const createHqUserSchema = z.object({
  body: z.object({


    'full_name': z.string({ error: 'full_name is required' }).min(1, 'full_name cannot be empty').trim(),



    'email': z.string({ error: 'email is required' }).email().max(255).trim(),



    'phone': z.string({ error: 'phone is required' }).min(1, 'phone cannot be empty').trim(),



    'role_name': z.string({ error: 'role_name is required' }).min(1, 'role_name cannot be empty').trim(),



    'region': z.string({ error: 'region is required' }).min(1, 'region cannot be empty').trim(),



    'store_name': z.string({ error: 'store_name is required' }).min(1, 'store_name cannot be empty').trim(),



    'audit_notes': z.string({ error: 'audit_notes is required' }).min(1, 'audit_notes cannot be empty').trim(),


    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional()
      .default('active'),
  }),
});

/**
 * Schema for updating a hqUser
 */
export const updateHqUserSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'HqUser ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'HqUser ID must be a valid number',
      }),
  }),
  body: z.object({


    'full_name': z.string().trim().optional().nullable(),



    // ***** Start Form Builder Testing_5_11 *****
    'email': z.preprocess((value) => value === '' ? null : value, z.string().email().max(255).trim().optional().nullable()),
    // **** End Form Builder Testing_5_11 ****



    'phone': z.string().trim().optional().nullable(),



    'role_name': z.string().trim().optional().nullable(),



    'region': z.string().trim().optional().nullable(),



    'store_name': z.string().trim().optional().nullable(),



    'audit_notes': z.string().trim().optional().nullable(),


    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional(),
  }),
});

/**
 * Schema for getting a hqUser by ID
 */
export const getHqUserByIdSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'HqUser ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'HqUser ID must be a valid number',
      }),
  }),
});

/**
 * Schema for deleting a hqUser
 */
export const deleteHqUserSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'HqUser ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'HqUser ID must be a valid number',
      }),
  }),
});

/**
 * Schema for listing hqUsers
 */
export const listHqUsersSchema = z.object({
  query: withPaginationQuery({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'full_name', 'email', 'phone', 'role_name', 'region', 'store_name', 'audit_notes', 'created_at', 'updated_at'], {
        error: 'Invalid sort field',
      })
      .optional()
      .default('full_name'),
    sort_order: z
      .enum(['ASC', 'DESC'], {
        error: 'Sort order must be ASC or DESC',
      })
      .optional()
      .default('ASC'),
  }),
});

/**
 * Schema for exporting hqUsers to Excel
 */
export const exportHqUsersSchema = z.object({
  query: z.object({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'full_name', 'email', 'phone', 'role_name', 'region', 'store_name', 'audit_notes', 'created_at', 'updated_at'], {
        error: 'Invalid sort field',
      })
      .optional()
      .default('full_name'),
    sort_order: z
      .enum(['ASC', 'DESC'], {
        error: 'Sort order must be ASC or DESC',
      })
      .optional()
      .default('ASC'),
  }),
});


/**
 * Schema for hqUser import template download
 */
export const importHqUserTemplateSchema = z.object({
  query: z.object({
    format: z.enum(['csv', 'xlsx']).optional().default('csv'),
  }),
});
