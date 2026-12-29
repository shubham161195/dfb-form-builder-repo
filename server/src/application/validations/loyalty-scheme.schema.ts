
import { z } from 'zod';
import { withPaginationQuery } from './pagination.schema';

/**
 * Schema for creating a loyaltyScheme
 */
export const createLoyaltySchemeSchema = z.object({
  body: z.object({


    'customer_name': z.string({ error: 'customer_name is required' }).min(1, 'customer_name cannot be empty').trim(),



    'tier_name': z.string({ error: 'tier_name is required' }).min(1, 'tier_name cannot be empty').trim(),



    'email': z.string({ error: 'email is required' }).email().max(255).trim(),



    'phone': z.string({ error: 'phone is required' }).min(1, 'phone cannot be empty').trim(),



    'loyalty_number': z.string({ error: 'loyalty_number is required' }).min(1, 'loyalty_number cannot be empty').trim(),



    'points_per_hundred': z.coerce.number({ error: 'points_per_hundred is required' }),



    'spend_threshold': z.coerce.number({ error: 'spend_threshold is required' }),



    'offer_name': z.string({ error: 'offer_name is required' }).min(1, 'offer_name cannot be empty').trim(),



    'city': z.string({ error: 'city is required' }).min(1, 'city cannot be empty').trim(),



    'start_date': z.string({ error: 'start_date is required' }).min(1, 'start_date cannot be empty').trim(),



    'end_date': z.string({ error: 'end_date is required' }).min(1, 'end_date cannot be empty').trim(),


    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional()
      .default('active'),
  }),
});

/**
 * Schema for updating a loyaltyScheme
 */
export const updateLoyaltySchemeSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'LoyaltyScheme ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'LoyaltyScheme ID must be a valid number',
      }),
  }),
  body: z.object({


    'customer_name': z.string().trim().optional().nullable(),



    'tier_name': z.string().trim().optional().nullable(),



    // ***** Start Form Builder Testing_5_11 *****
    'email': z.preprocess((value) => value === '' ? null : value, z.string().email().max(255).trim().optional().nullable()),
    // **** End Form Builder Testing_5_11 ****



    'phone': z.string().trim().optional().nullable(),



    'loyalty_number': z.string().trim().optional().nullable(),



    'points_per_hundred': z.coerce.number().optional().nullable(),



    'spend_threshold': z.coerce.number().optional().nullable(),



    'offer_name': z.string().trim().optional().nullable(),



    'city': z.string().trim().optional().nullable(),



    'start_date': z.string().trim().optional().nullable(),



    'end_date': z.string().trim().optional().nullable(),


    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional(),
  }),
});

/**
 * Schema for getting a loyaltyScheme by ID
 */
export const getLoyaltySchemeByIdSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'LoyaltyScheme ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'LoyaltyScheme ID must be a valid number',
      }),
  }),
});

/**
 * Schema for deleting a loyaltyScheme
 */
export const deleteLoyaltySchemeSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'LoyaltyScheme ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'LoyaltyScheme ID must be a valid number',
      }),
  }),
});

/**
 * Schema for listing loyaltySchemes
 */
export const listLoyaltySchemesSchema = z.object({
  query: withPaginationQuery({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'customer_name', 'tier_name', 'email', 'phone', 'loyalty_number', 'points_per_hundred', 'spend_threshold', 'offer_name', 'city', 'start_date', 'end_date', 'created_at', 'updated_at'], {
        error: 'Invalid sort field',
      })
      .optional()
      .default('customer_name'),
    sort_order: z
      .enum(['ASC', 'DESC'], {
        error: 'Sort order must be ASC or DESC',
      })
      .optional()
      .default('ASC'),
  }),
});

/**
 * Schema for exporting loyaltySchemes to Excel
 */
export const exportLoyaltySchemesSchema = z.object({
  query: z.object({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'customer_name', 'tier_name', 'email', 'phone', 'loyalty_number', 'points_per_hundred', 'spend_threshold', 'offer_name', 'city', 'start_date', 'end_date', 'created_at', 'updated_at'], {
        error: 'Invalid sort field',
      })
      .optional()
      .default('customer_name'),
    sort_order: z
      .enum(['ASC', 'DESC'], {
        error: 'Sort order must be ASC or DESC',
      })
      .optional()
      .default('ASC'),
  }),
});


/**
 * Schema for loyaltyScheme import template download
 */
export const importLoyaltySchemeTemplateSchema = z.object({
  query: z.object({
    format: z.enum(['csv', 'xlsx']).optional().default('csv'),
  }),
});
