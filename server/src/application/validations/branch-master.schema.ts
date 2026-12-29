'use strict';

import { z } from 'zod';
import { withPaginationQuery } from './pagination.schema';

const locationIdField = z.coerce
  .number({ error: 'Location ID must be a number' })
  .int('Location ID must be an integer')
  .positive('Location ID must be a positive number');

const contactNoField = z
  .string()
  .trim()
  .max(20, 'Contact number must not exceed 20 characters')
  .optional()
  .nullable();

const emptyStringToNull = (val: unknown): unknown => {
  if (val === '' || val === null || val === undefined) return null;
  if (typeof val === 'string' && val.trim() === '') return null;
  return val;
};

const pinField = z.preprocess(
  emptyStringToNull,
  z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'PIN must be a 6-digit number')
    .optional()
    .nullable(),
);

const latField = z.preprocess(
  emptyStringToNull,
  z.coerce
    .number({ error: 'Latitude must be a number' })
    .min(-90, 'Latitude must be between -90 and 90')
    .max(90, 'Latitude must be between -90 and 90')
    .optional()
    .nullable(),
);

const longField = z.preprocess(
  emptyStringToNull,
  z.coerce
    .number({ error: 'Longitude must be a number' })
    .min(-180, 'Longitude must be between -180 and 180')
    .max(180, 'Longitude must be between -180 and 180')
    .optional()
    .nullable(),
);

const relationIdField = z.preprocess(
  emptyStringToNull,
  z.coerce
    .number({ error: 'ID must be a number' })
    .int('ID must be an integer')
    .positive('ID must be a positive number')
    .optional()
    .nullable(),
);

const ifscField = z.preprocess(
  emptyStringToNull,
  z
    .string()
    .trim()
    .transform((v) => v.toUpperCase())
    .refine((v) => /^[A-Z]{4}0[A-Z0-9]{6}$/.test(v), {
      message: 'IFSC must match format ABCD0123456',
    })
    .optional()
    .nullable(),
);

const upiIdField = z.preprocess(
  emptyStringToNull,
  z
    .string()
    .trim()
    .regex(/^[\w.\-]{2,256}@[a-zA-Z]{2,64}$/, 'UPI ID must be in format user@bank')
    .optional()
    .nullable(),
);

const accountNameField = z
  .string()
  .trim()
  .max(150, 'Account name must not exceed 150 characters')
  .optional()
  .nullable();

const accountNumberField = z
  .string()
  .trim()
  .max(50, 'Account number must not exceed 50 characters')
  .optional()
  .nullable();

const extendedBranchFields = {
  pin: pinField,
  lat: latField,
  long: longField,
  ro_type_id: relationIdField,
  ro_ownership_type_id: relationIdField,
  menu_card_id: relationIdField,
  account_name: accountNameField,
  account_number: accountNumberField,
  ifsc: ifscField,
  upi_id: upiIdField,
};

const locationTrioBody = {
  state_id: locationIdField,
  district_id: locationIdField,
  city_id: locationIdField,
};

const locationIdQuery = z
  .string()
  .optional()
  .transform((val) => (val ? parseInt(val, 10) : undefined))
  .refine((val) => val === undefined || (!isNaN(val) && val > 0), {
    message: 'Location ID must be a valid number',
  });

const locationTrioQuery = {
  state_id: locationIdQuery,
  district_id: locationIdQuery,
  city_id: locationIdQuery,
};

function refineLocationTrio(
  data: { state_id?: number; district_id?: number; city_id?: number },
  ctx: z.RefinementCtx,
): void {
  const hasState = data.state_id !== undefined;
  const hasDistrict = data.district_id !== undefined;
  const hasCity = data.city_id !== undefined;
  const anyPresent = hasState || hasDistrict || hasCity;
  const allPresent = hasState && hasDistrict && hasCity;

  if (anyPresent && !allPresent) {
    if (!hasState) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'State ID is required when updating location fields',
        path: ['state_id'],
      });
    }
    if (!hasDistrict) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'District ID is required when updating location fields',
        path: ['district_id'],
      });
    }
    if (!hasCity) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'City ID is required when updating location fields',
        path: ['city_id'],
      });
    }
  }
}

export const createBranchSchema = z.object({
  body: z.object({
    branch_name: z
      .string({
        error: 'Branch name is required',
      })
      .min(1, 'Branch name cannot be empty')
      .max(150, 'Branch name must not exceed 150 characters')
      .trim(),
    branch_code: z
      .string({
        error: 'Branch code is required',
      })
      .min(1, 'Branch code cannot be empty')
      .max(50, 'Branch code must not exceed 50 characters')
      .trim(),
    address: z
      .string()
      .max(1000, 'Address must not exceed 1000 characters')
      .trim()
      .optional()
      .nullable(),
    parent_id: z
      .number({
        error: 'Parent ID must be a number',
      })
      .int('Parent ID must be an integer')
      .positive('Parent ID must be a positive number')
      .optional()
      .nullable(),
    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be active or inactive',
      })
      .optional()
      .default('active'),
    ...locationTrioBody,
    contact_no: contactNoField,
    ...extendedBranchFields,
  }),
});

export const updateBranchSchema = z.object({
  params: z.object({
    id: z
      .string({
        error: 'Branch ID is required',
      })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'Branch ID must be a valid number',
      }),
  }),
  body: z
    .object({
      branch_name: z
        .string()
        .min(1, 'Branch name cannot be empty')
        .max(150, 'Branch name must not exceed 150 characters')
        .trim()
        .optional(),
      branch_code: z
        .string()
        .min(1, 'Branch code cannot be empty')
        .max(50, 'Branch code must not exceed 50 characters')
        .trim()
        .optional(),
      address: z
        .string()
        .max(1000, 'Address must not exceed 1000 characters')
        .trim()
        .optional()
        .nullable(),
      parent_id: z
        .number({
          error: 'Parent ID must be a number',
        })
        .int('Parent ID must be an integer')
        .positive('Parent ID must be a positive number')
        .optional()
        .nullable(),
      status: z
        .enum(['active', 'inactive'], {
          error: 'Status must be active or inactive',
        })
        .optional(),
      state_id: locationIdField.optional(),
      district_id: locationIdField.optional(),
      city_id: locationIdField.optional(),
      contact_no: contactNoField,
      ...extendedBranchFields,
    })
    .superRefine(refineLocationTrio),
});

export const getBranchTreeSchema = z.object({
  query: z.object({
    active_only: z
      .enum(['true', 'false'])
      .optional()
      .default('true')
      .transform((val) => val === 'true'),
  }),
});

export const getBranchChildrenSchema = z.object({
  params: z.object({
    id: z
      .string({
        error: 'Branch ID is required',
      })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'Branch ID must be a valid number',
      }),
  }),
  query: z.object({
    active_only: z
      .enum(['true', 'false'])
      .optional()
      .default('false')
      .transform((val) => val === 'true'),
  }),
});

export const getBranchDescendantsSchema = getBranchChildrenSchema;

export const getBranchByIdSchema = z.object({
  params: z.object({
    id: z
      .string({
        error: 'Branch ID is required',
      })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'Branch ID must be a valid number',
      }),
  }),
});

export const deleteBranchSchema = z.object({
  params: z.object({
    id: z
      .string({
        error: 'Branch ID is required',
      })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'Branch ID must be a valid number',
      }),
  }),
});

export const listBranchesSchema = z.object({
  query: withPaginationQuery({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),
    parent_id: z
      .string()
      .optional()
      .transform((val) => (val ? parseInt(val, 10) : undefined))
      .refine((val) => val === undefined || (!isNaN(val) && val > 0), {
        message: 'Parent ID must be a valid number',
      }),
    ...locationTrioQuery,
    sort_by: z
      .enum(['id', 'branch_name', 'branch_code', 'created_at', 'updated_at'], {
        error: 'Sort by must be one of: branch_name, branch_code, created_at, updated_at',
      })
      .optional()
      .default('branch_name'),
    sort_order: z
      .enum(['ASC', 'DESC'], {
        error: 'Sort order must be ASC or DESC',
      })
      .optional()
      .default('ASC'),
  }),
});

/**
 * Schema for exporting branches to Excel
 */
export const exportBranchesSchema = z.object({
  query: z.object({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),
    parent_id: z
      .string()
      .optional()
      .transform((val) => (val ? parseInt(val, 10) : undefined))
      .refine((val) => val === undefined || (!isNaN(val) && val > 0), {
        message: 'Parent ID must be a valid number',
      }),
    ...locationTrioQuery,
    sort_by: z
      .enum(['id', 'branch_name', 'branch_code', 'created_at', 'updated_at'], {
        error: 'Sort by must be one of: branch_name, branch_code, created_at, updated_at',
      })
      .optional()
      .default('branch_name'),
    sort_order: z
      .enum(['ASC', 'DESC'], {
        error: 'Sort order must be ASC or DESC',
      })
      .optional()
      .default('ASC'),
  }),
});

const branchVendorSkuPairSchema = z.object({
  branch_id: z.coerce.number().int().positive(),
  vendor_sku_id: z.coerce.number().int().positive(),
});

const branchVendorMaterialPairSchema = z.object({
  branch_id: z.coerce.number().int().positive(),
  vendor_material_id: z.coerce.number().int().positive(),
});

/**
 * Schema for assigning vendor SKUs and materials to branches
 */
export const assignBranchVendorSchema = z.object({
  body: z
    .object({
      vendor_sku: z.array(branchVendorSkuPairSchema).optional().default([]),
      vendor_material: z.array(branchVendorMaterialPairSchema).optional().default([]),
    })
    .refine((data) => data.vendor_sku.length > 0 || data.vendor_material.length > 0, {
      message: 'At least one vendor_sku or vendor_material assignment is required',
    }),
});

export const updateBranchVendorAssignmentSchema = assignBranchVendorSchema;
export const deleteBranchVendorAssignmentSchema = assignBranchVendorSchema;

export const listBranchVendorAssignmentsSchema = z.object({
  query: withPaginationQuery({
    branch_id: z.coerce.number().int().positive().optional(),
    vendor_sku_id: z.coerce.number().int().positive().optional(),
    vendor_material_id: z.coerce.number().int().positive().optional(),
  }),
});
