
import { z } from 'zod';
import { withPaginationQuery } from './pagination.schema';

/**
 * Schema for creating a menu-card
 */
export const createMenuCardSchema = z.object({
  body: z.object({

    name: z.string({ error: 'name is required' }).min(1, 'name cannot be empty').trim(),

    menu_card: z.preprocess(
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
 * Schema for updating a menu-card
 */
export const updateMenuCardSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'MenuCard ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'MenuCard ID must be a valid number',
      }),
  }),
  body: z.object({

    name: z.string().trim().optional().nullable(),

    menu_card: z.preprocess(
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
  }),
});

/**
 * Schema for getting a menu-card by ID
 */
export const getMenuCardByIdSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'MenuCard ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'MenuCard ID must be a valid number',
      }),
  }),
});

/**
 * Schema for deleting a menu-card
 */
export const deleteMenuCardSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'MenuCard ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'MenuCard ID must be a valid number',
      }),
  }),
});

/**
 * Schema for listing menu-cards
 */
export const listMenuCardsSchema = z.object({
  query: withPaginationQuery({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'name', 'menu_card', 'created_at', 'updated_at'], {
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
 * Schema for exporting menu-cards to Excel
 */
export const exportMenuCardsSchema = z.object({
  query: z.object({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'name', 'menu_card', 'created_at', 'updated_at'], {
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
 * Schema for menu-card import template download
 */
export const importMenuCardTemplateSchema = z.object({
  query: z.object({
    format: z.enum(['csv', 'xlsx']).optional().default('csv'),
  }),
});
