
import { z } from 'zod';
import { withPaginationQuery } from './pagination.schema';

const jsonValue = z.preprocess(
  (val) => {
    if (typeof val !== 'string') return val;
    const trimmed = val.trim();
    if (!trimmed) return null;
    try {
      return JSON.parse(trimmed);
    } catch {
      return val;
    }
  },
  z.any().optional().nullable()
);

/**
 * Schema for creating a qaComprehensiveFieldCoverage20261105
 */
export const createQaComprehensiveFieldCoverage20261105Schema = z.object({
  body: z.object({

    'state': z.coerce.number({ error: 'state is required' }),

    'district': z.coerce.number({ error: 'district is required' }),

    'city': z.coerce.number({ error: 'city is required' }),

    'full_name': z.string({ error: 'full_name is required' }).min(1, 'full_name cannot be empty').trim(),

    'contact_method': z.string({ error: 'contact_method is required' }).min(1, 'contact_method cannot be empty').trim(),

    'file_upload': z.string().trim().optional().nullable(),

    'theme_color': z.string().trim().optional().nullable(),

    'start_date': z.string().trim().optional().nullable(),

    'appointment': z.string().trim().optional().nullable(),

    // ***** Start Form Builder Testing_5_11 *****
    'email_address': z.preprocess((value) => value === '' ? null : value, z.string().email().max(255).trim().optional().nullable()),
    // **** End Form Builder Testing_5_11 ****

    'internal_token': z.string().trim().optional().nullable(),

    'billing_month': z.string().trim().optional().nullable(),

    'age': z.coerce.number().optional().nullable(),

    'account_password': z.string().trim().optional().nullable(),

    'satisfaction': z.coerce.number().optional().nullable(),

    'search_term': z.string().trim().optional().nullable(),

    'telephone': z.string().trim().optional().nullable(),

    'preferred_time': z.string().trim().optional().nullable(),

    'website': z.string().trim().optional().nullable(),

    'reporting_week': z.string().trim().optional().nullable(),

    'interests': jsonValue,

    'multi_select': jsonValue,

    'multi_image': jsonValue,

    'multi_file': jsonValue,

    'table': jsonValue,

    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional()
      .default('active'),
  }),
});

/**
 * Schema for updating a qaComprehensiveFieldCoverage20261105
 */
export const updateQaComprehensiveFieldCoverage20261105Schema = z.object({
  params: z.object({
    id: z
      .string({ error: 'QaComprehensiveFieldCoverage20261105 ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'QaComprehensiveFieldCoverage20261105 ID must be a valid number',
      }),
  }),
  body: z.object({

    'state': z.coerce.number().optional().nullable(),

    'district': z.coerce.number().optional().nullable(),

    'city': z.coerce.number().optional().nullable(),

    'full_name': z.string().trim().optional().nullable(),

    'contact_method': z.string().trim().optional().nullable(),

    'file_upload': z.string().trim().optional().nullable(),

    'theme_color': z.string().trim().optional().nullable(),

    'start_date': z.string().trim().optional().nullable(),

    'appointment': z.string().trim().optional().nullable(),

    // ***** Start Form Builder Testing_5_11 *****
    'email_address': z.preprocess((value) => value === '' ? null : value, z.string().email().max(255).trim().optional().nullable()),
    // **** End Form Builder Testing_5_11 ****

    'internal_token': z.string().trim().optional().nullable(),

    'billing_month': z.string().trim().optional().nullable(),

    'age': z.coerce.number().optional().nullable(),

    'account_password': z.string().trim().optional().nullable(),

    'satisfaction': z.coerce.number().optional().nullable(),

    'search_term': z.string().trim().optional().nullable(),

    'telephone': z.string().trim().optional().nullable(),

    'preferred_time': z.string().trim().optional().nullable(),

    'website': z.string().trim().optional().nullable(),

    'reporting_week': z.string().trim().optional().nullable(),

    'interests': jsonValue,

    'multi_select': jsonValue,

    'multi_image': jsonValue,

    'multi_file': jsonValue,

    'table': jsonValue,

    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional(),
  }),
});

/**
 * Schema for getting a qaComprehensiveFieldCoverage20261105 by ID
 */
export const getQaComprehensiveFieldCoverage20261105ByIdSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'QaComprehensiveFieldCoverage20261105 ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'QaComprehensiveFieldCoverage20261105 ID must be a valid number',
      }),
  }),
});

/**
 * Schema for deleting a qaComprehensiveFieldCoverage20261105
 */
export const deleteQaComprehensiveFieldCoverage20261105Schema = z.object({
  params: z.object({
    id: z
      .string({ error: 'QaComprehensiveFieldCoverage20261105 ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'QaComprehensiveFieldCoverage20261105 ID must be a valid number',
      }),
  }),
});

/**
 * Schema for listing qaComprehensiveFieldCoverage20261105s
 */
export const listQaComprehensiveFieldCoverage20261105sSchema = z.object({
  query: withPaginationQuery({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'state', 'district', 'city', 'full_name', 'contact_method', 'file_upload', 'theme_color', 'start_date', 'appointment', 'email_address', 'internal_token', 'billing_month', 'age', 'account_password', 'satisfaction', 'search_term', 'telephone', 'preferred_time', 'website', 'reporting_week', 'interests', 'created_at', 'updated_at'], {
        error: 'Invalid sort field',
      })
      .optional()
      .default('state'),
    sort_order: z
      .enum(['ASC', 'DESC'], {
        error: 'Sort order must be ASC or DESC',
      })
      .optional()
      .default('ASC'),
  }),
});

/**
 * Schema for exporting qaComprehensiveFieldCoverage20261105s to Excel
 */
export const exportQaComprehensiveFieldCoverage20261105sSchema = z.object({
  query: z.object({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'state', 'district', 'city', 'full_name', 'contact_method', 'file_upload', 'theme_color', 'start_date', 'appointment', 'email_address', 'internal_token', 'billing_month', 'age', 'account_password', 'satisfaction', 'search_term', 'telephone', 'preferred_time', 'website', 'reporting_week', 'interests', 'created_at', 'updated_at'], {
        error: 'Invalid sort field',
      })
      .optional()
      .default('state'),
    sort_order: z
      .enum(['ASC', 'DESC'], {
        error: 'Sort order must be ASC or DESC',
      })
      .optional()
      .default('ASC'),
  }),
});


/**
 * Schema for qaComprehensiveFieldCoverage20261105 import template download
 */
export const importQaComprehensiveFieldCoverage20261105TemplateSchema = z.object({
  query: z.object({
    format: z.enum(['csv', 'xlsx']).optional().default('csv'),
  }),
});
