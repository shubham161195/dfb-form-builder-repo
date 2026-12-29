
import { z } from 'zod';
import { withPaginationQuery } from './pagination.schema';

/**
 * Schema for creating a localCampaign
 */
export const createLocalCampaignSchema = z.object({
  body: z.object({


    'offer_name': z.string({ error: 'offer_name is required' }).min(1, 'offer_name cannot be empty').trim(),



    'offer_type': z.string({ error: 'offer_type is required' }).min(1, 'offer_type cannot be empty').trim(),



    'store_name': z.string({ error: 'store_name is required' }).min(1, 'store_name cannot be empty').trim(),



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
 * Schema for updating a localCampaign
 */
export const updateLocalCampaignSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'LocalCampaign ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'LocalCampaign ID must be a valid number',
      }),
  }),
  body: z.object({


    'offer_name': z.string().trim().optional().nullable(),



    'offer_type': z.string().trim().optional().nullable(),



    'store_name': z.string().trim().optional().nullable(),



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
 * Schema for getting a localCampaign by ID
 */
export const getLocalCampaignByIdSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'LocalCampaign ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'LocalCampaign ID must be a valid number',
      }),
  }),
});

/**
 * Schema for deleting a localCampaign
 */
export const deleteLocalCampaignSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'LocalCampaign ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'LocalCampaign ID must be a valid number',
      }),
  }),
});

/**
 * Schema for listing localCampaigns
 */
export const listLocalCampaignsSchema = z.object({
  query: withPaginationQuery({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'offer_name', 'offer_type', 'store_name', 'start_date', 'end_date', 'created_at', 'updated_at'], {
        error: 'Invalid sort field',
      })
      .optional()
      .default('offer_name'),
    sort_order: z
      .enum(['ASC', 'DESC'], {
        error: 'Sort order must be ASC or DESC',
      })
      .optional()
      .default('ASC'),
  }),
});

/**
 * Schema for exporting localCampaigns to Excel
 */
export const exportLocalCampaignsSchema = z.object({
  query: z.object({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'offer_name', 'offer_type', 'store_name', 'start_date', 'end_date', 'created_at', 'updated_at'], {
        error: 'Invalid sort field',
      })
      .optional()
      .default('offer_name'),
    sort_order: z
      .enum(['ASC', 'DESC'], {
        error: 'Sort order must be ASC or DESC',
      })
      .optional()
      .default('ASC'),
  }),
});


/**
 * Schema for localCampaign import template download
 */
export const importLocalCampaignTemplateSchema = z.object({
  query: z.object({
    format: z.enum(['csv', 'xlsx']).optional().default('csv'),
  }),
});
