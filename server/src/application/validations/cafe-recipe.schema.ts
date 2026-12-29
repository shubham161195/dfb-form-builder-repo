
import { z } from 'zod';
import { withPaginationQuery } from './pagination.schema';

/**
 * Schema for creating a cafeRecipe
 */
export const createCafeRecipeSchema = z.object({
  body: z.object({


    'recipe_name': z.string({ error: 'recipe_name is required' }).min(1, 'recipe_name cannot be empty').trim(),



    'recipe_id': z.string({ error: 'recipe_id is required' }).min(1, 'recipe_id cannot be empty').trim(),



    'sku_name': z.string({ error: 'sku_name is required' }).min(1, 'sku_name cannot be empty').trim(),



    'details': z.string({ error: 'details is required' }).min(1, 'details cannot be empty').trim(),



    'preparation_steps': z.string({ error: 'preparation_steps is required' }).min(1, 'preparation_steps cannot be empty').trim(),



    'ingredient_name': z.string({ error: 'ingredient_name is required' }).min(1, 'ingredient_name cannot be empty').trim(),



    'quantity': z.coerce.number({ error: 'quantity is required' }),



    'unit': z.string({ error: 'unit is required' }).min(1, 'unit cannot be empty').trim(),



    'compliance_certificate': z.string({ error: 'compliance_certificate is required' }).min(1, 'compliance_certificate cannot be empty').trim(),



    'version_no': z.string({ error: 'version_no is required' }).min(1, 'version_no cannot be empty').trim(),


    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional()
      .default('active'),
  }),
});

/**
 * Schema for updating a cafeRecipe
 */
export const updateCafeRecipeSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'CafeRecipe ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'CafeRecipe ID must be a valid number',
      }),
  }),
  body: z.object({


    'recipe_name': z.string().trim().optional().nullable(),



    'recipe_id': z.string().trim().optional().nullable(),



    'sku_name': z.string().trim().optional().nullable(),



    'details': z.string().trim().optional().nullable(),



    'preparation_steps': z.string().trim().optional().nullable(),



    'ingredient_name': z.string().trim().optional().nullable(),



    'quantity': z.coerce.number().optional().nullable(),



    'unit': z.string().trim().optional().nullable(),



    'compliance_certificate': z.string().trim().optional().nullable(),



    'version_no': z.string().trim().optional().nullable(),


    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional(),
  }),
});

/**
 * Schema for getting a cafeRecipe by ID
 */
export const getCafeRecipeByIdSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'CafeRecipe ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'CafeRecipe ID must be a valid number',
      }),
  }),
});

/**
 * Schema for deleting a cafeRecipe
 */
export const deleteCafeRecipeSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'CafeRecipe ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'CafeRecipe ID must be a valid number',
      }),
  }),
});

/**
 * Schema for listing cafeRecipes
 */
export const listCafeRecipesSchema = z.object({
  query: withPaginationQuery({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'recipe_name', 'recipe_id', 'sku_name', 'details', 'preparation_steps', 'ingredient_name', 'quantity', 'unit', 'compliance_certificate', 'version_no', 'created_at', 'updated_at'], {
        error: 'Invalid sort field',
      })
      .optional()
      .default('recipe_name'),
    sort_order: z
      .enum(['ASC', 'DESC'], {
        error: 'Sort order must be ASC or DESC',
      })
      .optional()
      .default('ASC'),
  }),
});

/**
 * Schema for exporting cafeRecipes to Excel
 */
export const exportCafeRecipesSchema = z.object({
  query: z.object({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'recipe_name', 'recipe_id', 'sku_name', 'details', 'preparation_steps', 'ingredient_name', 'quantity', 'unit', 'compliance_certificate', 'version_no', 'created_at', 'updated_at'], {
        error: 'Invalid sort field',
      })
      .optional()
      .default('recipe_name'),
    sort_order: z
      .enum(['ASC', 'DESC'], {
        error: 'Sort order must be ASC or DESC',
      })
      .optional()
      .default('ASC'),
  }),
});


/**
 * Schema for cafeRecipe import template download
 */
export const importCafeRecipeTemplateSchema = z.object({
  query: z.object({
    format: z.enum(['csv', 'xlsx']).optional().default('csv'),
  }),
});
