
import { z } from 'zod';
import { withPaginationQuery } from './pagination.schema';

/**
 * Schema for creating a opsReport
 */
export const createOpsReportSchema = z.object({
  body: z.object({


    'report_name': z.string({ error: 'report_name is required' }).min(1, 'report_name cannot be empty').trim(),



    'store_name': z.string({ error: 'store_name is required' }).min(1, 'store_name cannot be empty').trim(),



    'period': z.string({ error: 'period is required' }).min(1, 'period cannot be empty').trim(),



    'prepared_by': z.string({ error: 'prepared_by is required' }).min(1, 'prepared_by cannot be empty').trim(),



    'summary': z.string({ error: 'summary is required' }).min(1, 'summary cannot be empty').trim(),


    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional()
      .default('active'),
  }),
});

/**
 * Schema for updating a opsReport
 */
export const updateOpsReportSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'OpsReport ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'OpsReport ID must be a valid number',
      }),
  }),
  body: z.object({


    'report_name': z.string().trim().optional().nullable(),



    'store_name': z.string().trim().optional().nullable(),



    'period': z.string().trim().optional().nullable(),



    'prepared_by': z.string().trim().optional().nullable(),



    'summary': z.string().trim().optional().nullable(),


    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional(),
  }),
});

/**
 * Schema for getting a opsReport by ID
 */
export const getOpsReportByIdSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'OpsReport ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'OpsReport ID must be a valid number',
      }),
  }),
});

/**
 * Schema for deleting a opsReport
 */
export const deleteOpsReportSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'OpsReport ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'OpsReport ID must be a valid number',
      }),
  }),
});

/**
 * Schema for listing opsReports
 */
export const listOpsReportsSchema = z.object({
  query: withPaginationQuery({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'report_name', 'store_name', 'period', 'prepared_by', 'summary', 'created_at', 'updated_at'], {
        error: 'Invalid sort field',
      })
      .optional()
      .default('report_name'),
    sort_order: z
      .enum(['ASC', 'DESC'], {
        error: 'Sort order must be ASC or DESC',
      })
      .optional()
      .default('ASC'),
  }),
});

/**
 * Schema for exporting opsReports to Excel
 */
export const exportOpsReportsSchema = z.object({
  query: z.object({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'report_name', 'store_name', 'period', 'prepared_by', 'summary', 'created_at', 'updated_at'], {
        error: 'Invalid sort field',
      })
      .optional()
      .default('report_name'),
    sort_order: z
      .enum(['ASC', 'DESC'], {
        error: 'Sort order must be ASC or DESC',
      })
      .optional()
      .default('ASC'),
  }),
});


/**
 * Schema for opsReport import template download
 */
export const importOpsReportTemplateSchema = z.object({
  query: z.object({
    format: z.enum(['csv', 'xlsx']).optional().default('csv'),
  }),
});
