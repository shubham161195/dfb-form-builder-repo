
import { z } from 'zod';
import { withPaginationQuery } from './pagination.schema';

/**
 * Schema for creating a district
 */
export const createDistrictSchema = z.object({
  body: z.object({

    district_name: z.string({ error: 'district_name is required' }).min(1, 'district_name cannot be empty').trim(),

    state_id: z.coerce.number().optional().nullable(),

    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional()
      .default('active'),
  }),
});

/**
 * Schema for updating a district
 */
export const updateDistrictSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'District ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'District ID must be a valid number',
      }),
  }),
  body: z.object({

    district_name: z.string().trim().optional().nullable(),

    state_id: z.coerce.number().optional().nullable(),

    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional(),
  }),
});

/**
 * Schema for getting a district by ID
 */
export const getDistrictByIdSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'District ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'District ID must be a valid number',
      }),
  }),
});

/**
 * Schema for deleting a district
 */
export const deleteDistrictSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'District ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'District ID must be a valid number',
      }),
  }),
});

/**
 * Schema for listing districts
 */
export const listDistrictsSchema = z.object({
  query: withPaginationQuery({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),
    // ***** Start Form Builder Testing *****
    state_id: z.coerce.number().optional(),
    stateId: z.coerce.number().optional(),
    // **** End Form Builder Testing ****

    sort_by: z
      .enum(['id', 'district_name', 'state_id', 'created_at', 'updated_at'], {
        error: 'Invalid sort field',
      })
      .optional()
      .default('district_name'),
    sort_order: z
      .enum(['ASC', 'DESC'], {
        error: 'Sort order must be ASC or DESC',
      })
      .optional()
      .default('ASC'),
  }),
});

/**
 * Schema for exporting districts to Excel
 */
export const exportDistrictsSchema = z.object({
  query: z.object({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'district_name', 'state_id', 'created_at', 'updated_at'], {
        error: 'Invalid sort field',
      })
      .optional()
      .default('district_name'),
    sort_order: z
      .enum(['ASC', 'DESC'], {
        error: 'Sort order must be ASC or DESC',
      })
      .optional()
      .default('ASC'),
  }),
});

