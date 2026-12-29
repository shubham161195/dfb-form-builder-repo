
import { z } from 'zod';
import { withPaginationQuery } from './pagination.schema';

/**
 * Schema for creating a centralVendor
 */
export const createCentralVendorSchema = z.object({
  body: z.object({


    'vendor_name': z.string({ error: 'vendor_name is required' }).min(1, 'vendor_name cannot be empty').trim(),



    'vendor_id': z.string({ error: 'vendor_id is required' }).min(1, 'vendor_id cannot be empty').trim(),



    'contact_person': z.string({ error: 'contact_person is required' }).min(1, 'contact_person cannot be empty').trim(),



    'email': z.string({ error: 'email is required' }).email().max(255).trim(),



    'phone': z.string({ error: 'phone is required' }).min(1, 'phone cannot be empty').trim(),



    'gst_number': z.string({ error: 'gst_number is required' }).min(1, 'gst_number cannot be empty').trim(),



    'bank_account': z.string({ error: 'bank_account is required' }).min(1, 'bank_account cannot be empty').trim(),



    'address': z.string({ error: 'address is required' }).min(1, 'address cannot be empty').trim(),



    'compliance_document': z.string({ error: 'compliance_document is required' }).min(1, 'compliance_document cannot be empty').trim(),



    'contract_reference': z.string({ error: 'contract_reference is required' }).min(1, 'contract_reference cannot be empty').trim(),



    'sku_mapping': z.string({ error: 'sku_mapping is required' }).min(1, 'sku_mapping cannot be empty').trim(),


    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional()
      .default('active'),
  }),
});

/**
 * Schema for updating a centralVendor
 */
export const updateCentralVendorSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'CentralVendor ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'CentralVendor ID must be a valid number',
      }),
  }),
  body: z.object({


    'vendor_name': z.string().trim().optional().nullable(),



    'vendor_id': z.string().trim().optional().nullable(),



    'contact_person': z.string().trim().optional().nullable(),



    // ***** Start Form Builder Testing_5_11 *****
    'email': z.preprocess((value) => value === '' ? null : value, z.string().email().max(255).trim().optional().nullable()),
    // **** End Form Builder Testing_5_11 ****



    'phone': z.string().trim().optional().nullable(),



    'gst_number': z.string().trim().optional().nullable(),



    'bank_account': z.string().trim().optional().nullable(),



    'address': z.string().trim().optional().nullable(),



    'compliance_document': z.string().trim().optional().nullable(),



    'contract_reference': z.string().trim().optional().nullable(),



    'sku_mapping': z.string().trim().optional().nullable(),


    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional(),
  }),
});

/**
 * Schema for getting a centralVendor by ID
 */
export const getCentralVendorByIdSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'CentralVendor ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'CentralVendor ID must be a valid number',
      }),
  }),
});

/**
 * Schema for deleting a centralVendor
 */
export const deleteCentralVendorSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'CentralVendor ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'CentralVendor ID must be a valid number',
      }),
  }),
});

/**
 * Schema for listing centralVendors
 */
export const listCentralVendorsSchema = z.object({
  query: withPaginationQuery({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'vendor_name', 'vendor_id', 'contact_person', 'email', 'phone', 'gst_number', 'bank_account', 'address', 'compliance_document', 'contract_reference', 'sku_mapping', 'created_at', 'updated_at'], {
        error: 'Invalid sort field',
      })
      .optional()
      .default('vendor_name'),
    sort_order: z
      .enum(['ASC', 'DESC'], {
        error: 'Sort order must be ASC or DESC',
      })
      .optional()
      .default('ASC'),
  }),
});

/**
 * Schema for exporting centralVendors to Excel
 */
export const exportCentralVendorsSchema = z.object({
  query: z.object({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'vendor_name', 'vendor_id', 'contact_person', 'email', 'phone', 'gst_number', 'bank_account', 'address', 'compliance_document', 'contract_reference', 'sku_mapping', 'created_at', 'updated_at'], {
        error: 'Invalid sort field',
      })
      .optional()
      .default('vendor_name'),
    sort_order: z
      .enum(['ASC', 'DESC'], {
        error: 'Sort order must be ASC or DESC',
      })
      .optional()
      .default('ASC'),
  }),
});


/**
 * Schema for centralVendor import template download
 */
export const importCentralVendorTemplateSchema = z.object({
  query: z.object({
    format: z.enum(['csv', 'xlsx']).optional().default('csv'),
  }),
});
