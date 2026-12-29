
import { z } from 'zod';
import { withPaginationQuery } from './pagination.schema';

/**
 * Schema for creating a salesInsight
 */
export const createSalesInsightSchema = z.object({
  body: z.object({


    'report_name': z.string({ error: 'report_name is required' }).min(1, 'report_name cannot be empty').trim(),



    'store_name': z.string({ error: 'store_name is required' }).min(1, 'store_name cannot be empty').trim(),



    'product_name': z.string({ error: 'product_name is required' }).min(1, 'product_name cannot be empty').trim(),



    'period': z.string({ error: 'period is required' }).min(1, 'period cannot be empty').trim(),



    'sales_amount': z.coerce.number({ error: 'sales_amount is required' }),



    'mailer_note': z.string({ error: 'mailer_note is required' }).min(1, 'mailer_note cannot be empty').trim(),


    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional()
      .default('active'),
  }),
});

/**
 * Schema for updating a salesInsight
 */
export const updateSalesInsightSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'SalesInsight ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'SalesInsight ID must be a valid number',
      }),
  }),
  body: z.object({


    'report_name': z.string().trim().optional().nullable(),



    'store_name': z.string().trim().optional().nullable(),



    'product_name': z.string().trim().optional().nullable(),



    'period': z.string().trim().optional().nullable(),



    'sales_amount': z.coerce.number().optional().nullable(),



    'mailer_note': z.string().trim().optional().nullable(),


    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional(),
  }),
});

/**
 * Schema for getting a salesInsight by ID
 */
export const getSalesInsightByIdSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'SalesInsight ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'SalesInsight ID must be a valid number',
      }),
  }),
});

/**
 * Schema for deleting a salesInsight
 */
export const deleteSalesInsightSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'SalesInsight ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'SalesInsight ID must be a valid number',
      }),
  }),
});

/**
 * Schema for listing salesInsights
 */
export const listSalesInsightsSchema = z.object({
  query: withPaginationQuery({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'report_name', 'store_name', 'product_name', 'period', 'sales_amount', 'mailer_note', 'created_at', 'updated_at'], {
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
 * Schema for exporting salesInsights to Excel
 */
export const exportSalesInsightsSchema = z.object({
  query: z.object({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'report_name', 'store_name', 'product_name', 'period', 'sales_amount', 'mailer_note', 'created_at', 'updated_at'], {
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
 * Schema for salesInsight import template download
 */
export const importSalesInsightTemplateSchema = z.object({
  query: z.object({
    format: z.enum(['csv', 'xlsx']).optional().default('csv'),
  }),
});
