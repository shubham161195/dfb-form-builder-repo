'use strict';

import { z } from 'zod';
import { withPaginationQuery } from './pagination.schema';

export const createUserSchema = z.object({
  body: z.object({
    name: z.string({ error: 'Name is required' }).min(1).max(100).trim(),
    email: z.string({ error: 'Email is required' }).email().max(120).trim(),
    password: z.string({ error: 'Password is required' }).min(6).max(128),
    mobile: z.string().max(15).optional().nullable(),
    mobile_no2: z.string().max(15).optional().nullable(),
    remarks: z.string().max(2000).trim().optional().nullable(),
    photo_id: z.number().int().positive().optional().nullable(),
    role_id: z.number().int().positive().optional(),
    shift_id: z.number().int().positive().optional().nullable(),
    branch_ids: z.array(z.number().int().positive()).optional(),
  }),
});

export const updateUserSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'User ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'User ID must be a valid number',
      }),
  }),
  body: z.object({
    name: z.string().min(1).max(100).trim().optional(),
    email: z.string().email().max(120).trim().optional(),
    mobile: z.string().max(15).optional().nullable(),
    mobile_no2: z.string().max(15).optional().nullable(),
    remarks: z.string().max(2000).trim().optional().nullable(),
    photo_id: z.number().int().positive().optional().nullable(),
    role_id: z.number().int().positive().optional(),
    shift_id: z.number().int().positive().optional().nullable(),
    branch_ids: z.array(z.number().int().positive()).optional(),
    status: z.string().optional(),
  }),
});

export const getUserByIdSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'User ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'User ID must be a valid number',
      }),
  }),
});

export const deleteUserSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'User ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'User ID must be a valid number',
      }),
  }),
});

const userApprovalRequestIdSchema = z.object({
  params: z.object({
    requestId: z
      .string({ error: 'Approval request ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'Approval request ID must be a valid number',
      }),
  }),
});

export const approveUserApprovalSchema = userApprovalRequestIdSchema.extend({
  body: z.object({
    comment: z.string().max(1000).trim().optional(),
  }),
});

export const rejectUserApprovalSchema = userApprovalRequestIdSchema.extend({
  body: z.object({
    reason: z.string().max(1000).trim().optional(),
  }),
});

export const listUsersSchema = z.object({
  query: withPaginationQuery({
    search: z.string().trim().optional(),
    status: z.string().optional(),
    sort_by: z
      .enum(['id', 'name', 'email', 'created_at', 'updated_at'], {
        error: 'Sort by must be one of: name, email, created_at, updated_at',
      })
      .optional()
      .default('name'),
    sort_order: z.enum(['ASC', 'DESC']).optional().default('ASC'),
    include_approval: z.enum(['true', 'false']).optional(),
  }),
});

/**
 * Schema for exporting users to Excel
 */
export const exportUsersSchema = z.object({
  query: z.object({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),
    role_id: z
      .string()
      .optional()
      .transform((val) => (val ? parseInt(val, 10) : undefined))
      .refine((val) => val === undefined || (!isNaN(val) && val > 0), {
        message: 'Role ID must be a valid number',
      }),
    branch_id: z
      .string()
      .optional()
      .transform((val) => (val ? parseInt(val, 10) : undefined))
      .refine((val) => val === undefined || (!isNaN(val) && val > 0), {
        message: 'Branch ID must be a valid number',
      }),
    sort_by: z
      .enum(['id', 'name', 'email', 'created_at', 'updated_at'], {
        error: 'Sort by must be one of: name, email, created_at, updated_at',
      })
      .optional()
      .default('name'),
    sort_order: z.enum(['ASC', 'DESC']).optional().default('ASC'),
  }),
});
