import { z } from 'zod';
import { withPaginationQuery } from './pagination.schema';

const optionalNullableId = z.preprocess((value) => {
  if (value === '' || value === null || value === undefined) {
    return null;
  }
  return value;
}, z.coerce.number().int().positive().nullable().optional());

/**
 * Schema for creating a sku
 */
export const createSkuSchema = z.object({
  body: z.object({

    name: z.string({ error: 'name is required' }).min(1, 'name cannot be empty').trim(),

    version: z.string({ error: 'version is required' }).min(1, 'version cannot be empty').trim(),

    recipe_name: z
      .string({ error: 'recipe_name is required' })
      .min(1, 'recipe_name cannot be empty')
      .trim(),

    recipe_preparation: z
      .string({ error: 'recipe_preparation is required' })
      .min(1, 'recipe_preparation cannot be empty')
      .trim(),

    default_recipe_id: optionalNullableId,

    description: z.string().trim().optional().nullable(),

    image_id1: optionalNullableId,

    image_id2: optionalNullableId,

    image_id3: optionalNullableId,

    sku_type: z.preprocess(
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

    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional()
      .default('active'),
  }),
});

/**
 * Schema for updating a sku
 */
export const updateSkuSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'Sku ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'Sku ID must be a valid number',
      }),
  }),
  body: z
    .object({

    name: z.string().trim().optional().nullable(),

    recipe_id: z.coerce.number().optional(),

    version: z.string().trim().optional().nullable(),

    recipe_name: z.string().trim().optional().nullable(),

    recipe_preparation: z.string().trim().optional().nullable(),

    recipe_status: z.enum(['active', 'inactive']).optional(),

    default_recipe_id: optionalNullableId,

    description: z.string().trim().optional().nullable(),

    image_id1: optionalNullableId,

    image_id2: optionalNullableId,

    image_id3: optionalNullableId,

    sku_type: z.preprocess(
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

    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional(),
  })
    .superRefine((body, ctx) => {
      const hasRecipeChange =
        body.version !== undefined ||
        body.recipe_name !== undefined ||
        body.recipe_preparation !== undefined ||
        body.recipe_status !== undefined;
      if (hasRecipeChange && (body.recipe_id === undefined || body.recipe_id === null)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'recipe_id is required when updating recipe fields',
          path: ['recipe_id'],
        });
      }
    }),
});

/**
 * Schema for getting a sku by ID
 */
export const getSkuByIdSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'Sku ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'Sku ID must be a valid number',
      }),
  }),
});

/**
 * Schema for deleting a sku
 */
export const deleteSkuSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'Sku ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'Sku ID must be a valid number',
      }),
  }),
});

/**
 * Schema for listing skus
 */
export const listSkusSchema = z.object({
  query: withPaginationQuery({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'name', 'default_recipe_id', 'description', 'image_id1', 'image_id2', 'image_id3', 'sku_type', 'created_at', 'updated_at'], {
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
 * Schema for exporting skus to Excel
 */
export const exportSkusSchema = z.object({
  query: z.object({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'name', 'default_recipe_id', 'description', 'image_id1', 'image_id2', 'image_id3', 'sku_type', 'created_at', 'updated_at'], {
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
 * Schema for sku import template download
 */
export const importSkuTemplateSchema = z.object({
  query: z.object({
    format: z.enum(['csv', 'xlsx']).optional().default('csv'),
  }),
});
