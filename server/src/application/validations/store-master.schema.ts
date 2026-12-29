
import { z } from 'zod';
import { withPaginationQuery } from './pagination.schema';

function storedOptionKey(value: unknown) {
  if (value === undefined || value === null || value === '') return value;
  return String(value).trim();
}

function requireLocation(
  body: { state?: string | null; state_id?: string | null; district?: string | null; district_id?: string | null; city?: string | null; city_id?: string | null },
  ctx: z.RefinementCtx,
) {
  const pairs = [
    ['state_id', 'state', 'State'],
    ['district_id', 'district', 'District'],
    ['city_id', 'city', 'City'],
  ] as const;
  for (const [idKey, nameKey, label] of pairs) {
    const value = String(body[idKey] ?? body[nameKey] ?? '').trim();
    if (!value) {
      ctx.addIssue({ code: 'custom', path: [idKey], message: `${label} is required` });
    }
  }
}

/**
 * Schema for creating a storeMaster
 */
export const createStoreMasterSchema = z.object({
  body: z.object({


    'store_type': z.string({ error: 'store_type is required' }).min(1, 'store_type cannot be empty').trim(),



    'store_id': z.string({ error: 'store_id is required' }).min(1, 'store_id cannot be empty').trim(),



    'store_name': z.string({ error: 'store_name is required' }).min(1, 'store_name cannot be empty').trim(),



    'store_owner_name': z.string({ error: 'store_owner_name is required' }).min(1, 'store_owner_name cannot be empty').trim(),



    'bl_code': z.string({ error: 'bl_code is required' }).min(1, 'bl_code cannot be empty').trim().transform((val) => val.toUpperCase()),



    'email': z.string({ error: 'email is required' }).email().max(255).trim(),



    'phone': z.string({ error: 'phone is required' }).min(1, 'phone cannot be empty').trim(),



    'time_zone': z.string({ error: 'time_zone is required' }).min(1, 'time_zone cannot be empty').trim(),



    'store_format': z.string({ error: 'store_format is required' }).min(1, 'store_format cannot be empty').trim(),



    'opening_time': z.string({ error: 'opening_time is required' }).min(1, 'opening_time cannot be empty').trim(),



    'closing_time': z.string({ error: 'closing_time is required' }).min(1, 'closing_time cannot be empty').trim(),



    'gst_number': z.string({ error: 'gst_number is required' }).min(1, 'gst_number cannot be empty').trim(),



    'fssai_number': z.string({ error: 'fssai_number is required' }).min(1, 'fssai_number cannot be empty').trim(),



    'fssai_document': z.string({ error: 'fssai_document is required' }).min(1, 'fssai_document cannot be empty').trim(),



    'compliance_documents': z.preprocess(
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



    'pincode': z.string({ error: 'pincode is required' }).min(1, 'pincode cannot be empty').trim().transform((val) => val.toUpperCase()),



    'state': z.string().trim().optional().nullable(),

    'state_id': z.preprocess(storedOptionKey, z.string().trim().min(1).optional().nullable()),



    'district': z.string().trim().optional().nullable(),

    'district_id': z.preprocess(storedOptionKey, z.string().trim().min(1).optional().nullable()),



    'city': z.string().trim().optional().nullable(),

    'city_id': z.preprocess(storedOptionKey, z.string().trim().min(1).optional().nullable()),



    'address': z.string({ error: 'address is required' }).min(1, 'address cannot be empty').trim(),



    'pricing_group': z.string({ error: 'pricing_group is required' }).min(1, 'pricing_group cannot be empty').trim(),



    'loyalty_eligibility': z.string({ error: 'loyalty_eligibility is required' }).min(1, 'loyalty_eligibility cannot be empty').trim(),



    'allowed_devices': z.preprocess(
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



    'central_supplier': z.string({ error: 'central_supplier is required' }).min(1, 'central_supplier cannot be empty').trim(),



    'local_inventory_list': z.string({ error: 'local_inventory_list is required' }).min(1, 'local_inventory_list cannot be empty').trim(),



    'deactivation_document': z.string({ error: 'deactivation_document is required' }).min(1, 'deactivation_document cannot be empty').trim(),


    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional()
      .default('active'),
  }).catchall(z.any()).superRefine(requireLocation),
});

/**
 * Schema for updating a storeMaster
 */
export const updateStoreMasterSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'StoreMaster ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'StoreMaster ID must be a valid number',
      }),
  }),
  body: z.object({


    'store_type': z.string().trim().optional().nullable(),



    'store_id': z.string().trim().min(1, 'store_id cannot be empty').optional().nullable(),



    'store_name': z.string().trim().optional().nullable(),



    'store_owner_name': z.string().trim().optional().nullable(),



    'bl_code': z.string().trim().transform((val) => val.toUpperCase()).optional().nullable(),



    // ***** Start Form Builder Testing_5_11 *****
    'email': z.preprocess((value) => value === '' ? null : value, z.string().email().max(255).trim().optional().nullable()),
    // **** End Form Builder Testing_5_11 ****



    'phone': z.string().trim().optional().nullable(),



    'time_zone': z.string().trim().optional().nullable(),



    'store_format': z.string().trim().optional().nullable(),



    'opening_time': z.string().trim().optional().nullable(),



    'closing_time': z.string().trim().optional().nullable(),



    'gst_number': z.string().trim().optional().nullable(),



    'fssai_number': z.string().trim().optional().nullable(),



    'fssai_document': z.string().trim().optional().nullable(),



    'compliance_documents': z.preprocess(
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



    'pincode': z.string().trim().transform((val) => val.toUpperCase()).optional().nullable(),



    'state': z.string().trim().optional().nullable(),

    'state_id': z.preprocess(storedOptionKey, z.string().trim().min(1).optional().nullable()),



    'district': z.string().trim().optional().nullable(),

    'district_id': z.preprocess(storedOptionKey, z.string().trim().min(1).optional().nullable()),



    'city': z.string().trim().optional().nullable(),

    'city_id': z.preprocess(storedOptionKey, z.string().trim().min(1).optional().nullable()),



    'address': z.string().trim().optional().nullable(),



    'pricing_group': z.string().trim().optional().nullable(),



    'loyalty_eligibility': z.string().trim().optional().nullable(),



    'allowed_devices': z.preprocess(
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



    'central_supplier': z.string().trim().optional().nullable(),



    'local_inventory_list': z.string().trim().optional().nullable(),



    'deactivation_document': z.string().trim().optional().nullable(),


    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional(),
  }).catchall(z.any()),
});

/**
 * Schema for getting a storeMaster by ID
 */
export const getStoreMasterByIdSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'StoreMaster ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'StoreMaster ID must be a valid number',
      }),
  }),
});

/**
 * Schema for deleting a storeMaster
 */
export const deleteStoreMasterSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'StoreMaster ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'StoreMaster ID must be a valid number',
      }),
  }),
});

/**
 * Schema for listing storeMasters
 */
export const listStoreMastersSchema = z.object({
  query: withPaginationQuery({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'store_type', 'store_id', 'store_name', 'store_owner_name', 'bl_code', 'email', 'phone', 'time_zone', 'store_format', 'opening_time', 'closing_time', 'gst_number', 'fssai_number', 'fssai_document', 'compliance_documents', 'pincode', 'state', 'district', 'city', 'address', 'pricing_group', 'loyalty_eligibility', 'allowed_devices', 'central_supplier', 'local_inventory_list', 'deactivation_document', 'created_at', 'updated_at'], {
        error: 'Invalid sort field',
      })
      .optional()
      .default('store_type'),
    sort_order: z
      .enum(['ASC', 'DESC'], {
        error: 'Sort order must be ASC or DESC',
      })
      .optional()
      .default('ASC'),
  }),
});

/**
 * Schema for exporting storeMasters to Excel
 */
export const exportStoreMastersSchema = z.object({
  query: z.object({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'store_type', 'store_id', 'store_name', 'store_owner_name', 'bl_code', 'email', 'phone', 'time_zone', 'store_format', 'opening_time', 'closing_time', 'gst_number', 'fssai_number', 'fssai_document', 'compliance_documents', 'pincode', 'state', 'district', 'city', 'address', 'pricing_group', 'loyalty_eligibility', 'allowed_devices', 'central_supplier', 'local_inventory_list', 'deactivation_document', 'created_at', 'updated_at'], {
        error: 'Invalid sort field',
      })
      .optional()
      .default('store_type'),
    sort_order: z
      .enum(['ASC', 'DESC'], {
        error: 'Sort order must be ASC or DESC',
      })
      .optional()
      .default('ASC'),
  }),
});


/**
 * Schema for storeMaster import template download
 */
export const importStoreMasterTemplateSchema = z.object({
  query: z.object({
    format: z.enum(['csv', 'xlsx']).optional().default('csv'),
  }),
});
