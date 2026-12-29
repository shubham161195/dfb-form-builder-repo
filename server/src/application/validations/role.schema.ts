import { z } from 'zod';
import { withPaginationQuery } from './pagination.schema';

/**
 * Schema for creating a role
 */
export const createRoleSchema = z.object({
  body: z.object({
    name: z
      .string({
        error: 'Role name is required',
      })
      .min(1, 'Role name cannot be empty')
      .max(100, 'Role name must not exceed 100 characters')
      .trim(),
    description: z
      .string()
      .max(500, 'Description must not exceed 500 characters')
      .trim()
      .optional()
      .nullable(),
    is_active: z
      .boolean({
        error: 'is_active must be a boolean value',
      })
      .optional()
      .default(true),
  }),
});

/**
 * Schema for updating a role
 */
export const updateRoleSchema = z.object({
  params: z.object({
    id: z
      .string({
        error: 'Role ID is required',
      })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'Role ID must be a valid number',
      }),
  }),
  body: z.object({
    name: z
      .string()
      .min(1, 'Role name cannot be empty')
      .max(100, 'Role name must not exceed 100 characters')
      .trim()
      .optional(),
    description: z
      .string()
      .max(500, 'Description must not exceed 500 characters')
      .trim()
      .optional()
      .nullable(),
    is_active: z
      .boolean({
        error: 'is_active must be a boolean value',
      })
      .optional(),
  }),
});

/**
 * Schema for getting a role by ID
 */
export const getRoleByIdSchema = z.object({
  params: z.object({
    id: z
      .string({
        error: 'Role ID is required',
      })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'Role ID must be a valid number',
      }),
  }),
});

/**
 * Schema for deleting a role
 */
export const deleteRoleSchema = z.object({
  params: z.object({
    id: z
      .string({
        error: 'Role ID is required',
      })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'Role ID must be a valid number',
      }),
  }),
});

/**
 * Schema for listing roles
 */
export const listRolesSchema = z.object({
  query: withPaginationQuery({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive', 'true', 'false']).optional(),
    sort_by: z
      .enum(['id', 'name', 'created_at', 'updated_at'], {
        error: 'Sort by must be one of: name, created_at, updated_at',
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
 * Schema for exporting roles to Excel
 */
export const exportRolesSchema = z.object({
  query: z.object({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive', 'true', 'false']).optional(),
    sort_by: z
      .enum(['id', 'name', 'created_at', 'updated_at'], {
        error: 'Sort by must be one of: id, name, created_at, updated_at',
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
