
import { z } from 'zod';
import { withPaginationQuery } from './pagination.schema';

/**
 * Schema for creating a vendor_master
 */
export const createVendorMasterSchema = z.object({
  body: z.object({

    name: z.string({ error: 'name is required' }).min(1, 'name cannot be empty').trim(),

    description: z.string().trim().optional().nullable(),

    phone1: z.coerce.string({ error: 'phone1 is required' }).min(1, 'phone1 cannot be empty').max(20).trim(),

    phone2: z.coerce.string({ error: 'phone2 is required' }).min(1, 'phone2 cannot be empty').max(20).trim(),

    email: z.string({ error: 'email is required' }).email().max(255).trim(),

    addess: z.string({ error: 'addess is required' }).min(1, 'addess cannot be empty').trim(),

    Note: z.string({ error: 'Note is required' }).min(1, 'Note cannot be empty').trim(),

    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional()
      .default('active'),
  }),
});

/**
 * Schema for updating a vendor_master
 */
export const updateVendorMasterSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'VendorMaster ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'VendorMaster ID must be a valid number',
      }),
  }),
  body: z.object({

    name: z.string().trim().optional().nullable(),

    description: z.string().trim().optional().nullable(),

    phone1: z.coerce.string().trim().max(20).optional().nullable(),

    phone2: z.coerce.string().trim().max(20).optional().nullable(),

    email: z.string().email().max(255).trim().optional().nullable(),

    addess: z.string().trim().optional().nullable(),

    Note: z.string().trim().optional().nullable(),

    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional(),
  }),
});

/**
 * Schema for getting a vendor_master by ID
 */
export const getVendorMasterByIdSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'VendorMaster ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'VendorMaster ID must be a valid number',
      }),
  }),
});

/**
 * Schema for deleting a vendor_master
 */
export const deleteVendorMasterSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'VendorMaster ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'VendorMaster ID must be a valid number',
      }),
  }),
});

/**
 * Schema for listing vendor_masters
 */
export const listVendorMastersSchema = z.object({
  query: withPaginationQuery({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'name', 'description', 'phone1', 'phone2', 'email', 'addess', 'Note', 'created_at', 'updated_at'], {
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
 * Schema for exporting vendor_masters to Excel
 */
export const exportVendorMastersSchema = z.object({
  query: z.object({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'name', 'description', 'phone1', 'phone2', 'email', 'addess', 'Note', 'created_at', 'updated_at'], {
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
 * Schema for vendor_master import template download
 */
export const importVendorMasterTemplateSchema = z.object({
  query: z.object({
    format: z.enum(['csv', 'xlsx']).optional().default('csv'),
  }),
});

const vendorSkuPairSchema = z.object({
  vendor_id: z.coerce.number().int().positive(),
  sku_id: z.coerce.number().int().positive(),
});

const vendorMaterialPairSchema = z.object({
  vendor_id: z.coerce.number().int().positive(),
  material_id: z.coerce.number().int().positive(),
});

/**
 * Schema for assigning SKUs and materials to vendors
 */
export const assignVendorMasterSchema = z.object({
  body: z
    .object({
      sku: z.array(vendorSkuPairSchema).optional().default([]),
      material: z.array(vendorMaterialPairSchema).optional().default([]),
    })
    .refine((data) => data.sku.length > 0 || data.material.length > 0, {
      message: 'At least one sku or material assignment is required',
    }),
});

/** Same payload as assign; used for vendor assignment update (sync/replace per vendor). */
export const updateVendorAssignmentSchema = assignVendorMasterSchema;

export const listVendorAssignmentsSchema = z.object({
  query: withPaginationQuery({
    vendor_id: z.coerce.number().int().positive().optional(),
    sku_id: z.coerce.number().int().positive().optional(),
    material_id: z.coerce.number().int().positive().optional(),
  }),
});

/** Vendor-wise active assigned SKU/material dropdown list. */
export const listVendorAssignmentActiveSchema = z.object({
  query: z.object({
    vendor_id: z.coerce.number().int().positive(),
  }),
});
