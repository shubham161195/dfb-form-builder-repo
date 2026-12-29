
import { z } from 'zod';
import { withPaginationQuery } from './pagination.schema';

const optionalForeignId = z.preprocess(
  (value) => {
    if (value === undefined) return undefined;
    if (value === null || value === '' || value === 0 || value === '0') return null;
    return value;
  },
  z.coerce.number().int().positive().nullable().optional()
);

const optionalStoredId = z.preprocess(
  (value) => {
    if (value === undefined) return undefined;
    if (value === null || value === '') return null;
    return String(value).trim();
  },
  z.string().max(64).nullable().optional()
);

/**
 * Schema for creating a demoFormTesting
 */
export const createDemoFormTestingSchema = z.object({
  body: z.object({


    'name': z.string({ error: 'name is required' }).min(1, 'name cannot be empty').trim(),



    'multi_select': z.preprocess(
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
    ),



    'multi_images': z.preprocess(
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
    ),



    'menu_items': z.preprocess(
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
    ),



    'state_id': optionalForeignId,



    'district_id': optionalForeignId,

    'country_id': optionalStoredId,

    'external_state_id': optionalStoredId,

    'city_id': optionalStoredId,


    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional()
      .default('active'),
  }),
});

/**
 * Schema for updating a demoFormTesting
 */
export const updateDemoFormTestingSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'DemoFormTesting ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'DemoFormTesting ID must be a valid number',
      }),
  }),
  body: z.object({


    'name': z.string().trim().optional().nullable(),



    'multi_select': z.preprocess(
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
    ),



    'multi_images': z.preprocess(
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
    ),



    'menu_items': z.preprocess(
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
    ),



    'state_id': optionalForeignId,



    'district_id': optionalForeignId,

    'country_id': optionalStoredId,

    'external_state_id': optionalStoredId,

    'city_id': optionalStoredId,


    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional(),
  }),
});

/**
 * Schema for getting a demoFormTesting by ID
 */
export const getDemoFormTestingByIdSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'DemoFormTesting ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'DemoFormTesting ID must be a valid number',
      }),
  }),
});

/**
 * Schema for deleting a demoFormTesting
 */
export const deleteDemoFormTestingSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'DemoFormTesting ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'DemoFormTesting ID must be a valid number',
      }),
  }),
});

/**
 * Schema for listing demoFormTestings
 */
export const listDemoFormTestingsSchema = z.object({
  query: withPaginationQuery({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'name', 'multi_select', 'multi_images', 'menu_items', 'state_id', 'district_id', 'country_id', 'external_state_id', 'city_id', 'created_at', 'updated_at'], {
        error: 'Invalid sort field',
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
 * Schema for exporting demoFormTestings to Excel
 */
export const exportDemoFormTestingsSchema = z.object({
  query: z.object({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'name', 'multi_select', 'multi_images', 'menu_items', 'state_id', 'district_id', 'country_id', 'external_state_id', 'city_id', 'created_at', 'updated_at'], {
        error: 'Invalid sort field',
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
 * Schema for demoFormTesting import template download
 */
export const importDemoFormTestingTemplateSchema = z.object({
  query: z.object({
    format: z.enum(['csv', 'xlsx']).optional().default('csv'),
  }),
});
