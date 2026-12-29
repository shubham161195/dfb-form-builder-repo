
import { z } from 'zod';
import { withPaginationQuery } from './pagination.schema';

/**
 * Schema for creating a city
 */
export const createCitySchema = z.object({
  body: z.object({

    name: z.string({ error: 'name is required' }).min(1, 'name cannot be empty').trim(),

    district_id: z.coerce.number().optional().nullable(),

    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional()
      .default('active'),
  }),
});

/**
 * Schema for updating a city
 */
export const updateCitySchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'City ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'City ID must be a valid number',
      }),
  }),
  body: z.object({

    name: z.string().trim().optional().nullable(),

    district_id: z.coerce.number().optional().nullable(),

    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional(),
  }),
});

/**
 * Schema for getting a city by ID
 */
export const getCityByIdSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'City ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'City ID must be a valid number',
      }),
  }),
});

/**
 * Schema for deleting a city
 */
export const deleteCitySchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'City ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'City ID must be a valid number',
      }),
  }),
});

/**
 * Schema for listing cities
 */
export const listCitiesSchema = z.object({
  query: withPaginationQuery({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),
    // ***** Start Form Builder Testing *****
    district_id: z.coerce.number().optional(),
    districtId: z.coerce.number().optional(),
    // **** End Form Builder Testing ****

    sort_by: z
      .enum(['id', 'name', 'district_id', 'created_at', 'updated_at'], {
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
 * Schema for exporting cities to Excel
 */
export const exportCitiesSchema = z.object({
  query: z.object({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'name', 'district_id', 'created_at', 'updated_at'], {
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

