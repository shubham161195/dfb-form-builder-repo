
import { z } from 'zod';
import { withPaginationQuery } from './pagination.schema';

/**
 * Schema for creating a image-library
 */
export const createImageLibrarySchema = z.object({
  body: z.object({

    image: z.string().trim().max(500).optional().nullable(),

    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional()
      .default('active'),
  }),
});

/**
 * Schema for updating a image-library
 */
export const updateImageLibrarySchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'ImageLibrary ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'ImageLibrary ID must be a valid number',
      }),
  }),
  body: z.object({

    image: z.string().trim().max(500).optional().nullable(),

    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional(),
  }),
});

/**
 * Schema for getting a image-library by ID
 */
export const getImageLibraryByIdSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'ImageLibrary ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'ImageLibrary ID must be a valid number',
      }),
  }),
});

/**
 * Schema for deleting a image-library
 */
export const deleteImageLibrarySchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'ImageLibrary ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'ImageLibrary ID must be a valid number',
      }),
  }),
});

/**
 * Schema for listing image-libraries
 */
export const listImageLibrariesSchema = z.object({
  query: withPaginationQuery({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'image', 'created_at', 'updated_at'], {
        error: 'Invalid sort field',
      })
      .optional()
      .default('image'),
    sort_order: z
      .enum(['ASC', 'DESC'], {
        error: 'Sort order must be ASC or DESC',
      })
      .optional()
      .default('ASC'),
  }),
});

/**
 * Schema for exporting image-libraries to Excel
 */
export const exportImageLibrariesSchema = z.object({
  query: z.object({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'image', 'created_at', 'updated_at'], {
        error: 'Invalid sort field',
      })
      .optional()
      .default('image'),
    sort_order: z
      .enum(['ASC', 'DESC'], {
        error: 'Sort order must be ASC or DESC',
      })
      .optional()
      .default('ASC'),
  }),
});


/**
 * Schema for image-library import template download
 */
export const importImageLibraryTemplateSchema = z.object({
  query: z.object({
    format: z.enum(['csv', 'xlsx']).optional().default('csv'),
  }),
});
