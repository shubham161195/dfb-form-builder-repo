
import { z } from 'zod';
import { withPaginationQuery } from './pagination.schema';

/**
 * Schema for creating a storeDevice
 */
export const createStoreDeviceSchema = z.object({
  body: z.object({


    'device_type': z.string({ error: 'device_type is required' }).min(1, 'device_type cannot be empty').trim(),



    'device_id': z.string({ error: 'device_id is required' }).min(1, 'device_id cannot be empty').trim(),



    'serial_number': z.string({ error: 'serial_number is required' }).min(1, 'serial_number cannot be empty').trim(),



    'model_name': z.string({ error: 'model_name is required' }).min(1, 'model_name cannot be empty').trim(),



    'device_status': z.string({ error: 'device_status is required' }).min(1, 'device_status cannot be empty').trim(),



    'store_name': z.string({ error: 'store_name is required' }).min(1, 'store_name cannot be empty').trim(),



    'install_date': z.string({ error: 'install_date is required' }).min(1, 'install_date cannot be empty').trim(),



    'warranty_until': z.string({ error: 'warranty_until is required' }).min(1, 'warranty_until cannot be empty').trim(),



    'ownership': z.string({ error: 'ownership is required' }).min(1, 'ownership cannot be empty').trim(),


    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional()
      .default('active'),
  }),
});

/**
 * Schema for updating a storeDevice
 */
export const updateStoreDeviceSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'StoreDevice ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'StoreDevice ID must be a valid number',
      }),
  }),
  body: z.object({


    'device_type': z.string().trim().optional().nullable(),



    'device_id': z.string().trim().optional().nullable(),



    'serial_number': z.string().trim().optional().nullable(),



    'model_name': z.string().trim().optional().nullable(),



    'device_status': z.string().trim().optional().nullable(),



    'store_name': z.string().trim().optional().nullable(),



    'install_date': z.string().trim().optional().nullable(),



    'warranty_until': z.string().trim().optional().nullable(),



    'ownership': z.string().trim().optional().nullable(),


    status: z
      .enum(['active', 'inactive'], {
        error: 'Status must be either active or inactive',
      })
      .optional(),
  }),
});

/**
 * Schema for getting a storeDevice by ID
 */
export const getStoreDeviceByIdSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'StoreDevice ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'StoreDevice ID must be a valid number',
      }),
  }),
});

/**
 * Schema for deleting a storeDevice
 */
export const deleteStoreDeviceSchema = z.object({
  params: z.object({
    id: z
      .string({ error: 'StoreDevice ID is required' })
      .transform((val) => parseInt(val, 10))
      .refine((val) => !isNaN(val) && val > 0, {
        message: 'StoreDevice ID must be a valid number',
      }),
  }),
});

/**
 * Schema for listing storeDevices
 */
export const listStoreDevicesSchema = z.object({
  query: withPaginationQuery({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'device_type', 'device_id', 'serial_number', 'model_name', 'device_status', 'store_name', 'install_date', 'warranty_until', 'ownership', 'created_at', 'updated_at'], {
        error: 'Invalid sort field',
      })
      .optional()
      .default('device_type'),
    sort_order: z
      .enum(['ASC', 'DESC'], {
        error: 'Sort order must be ASC or DESC',
      })
      .optional()
      .default('ASC'),
  }),
});

/**
 * Schema for exporting storeDevices to Excel
 */
export const exportStoreDevicesSchema = z.object({
  query: z.object({
    search: z.string().trim().optional(),
    status: z.enum(['active', 'inactive']).optional(),

    sort_by: z
      .enum(['id', 'device_type', 'device_id', 'serial_number', 'model_name', 'device_status', 'store_name', 'install_date', 'warranty_until', 'ownership', 'created_at', 'updated_at'], {
        error: 'Invalid sort field',
      })
      .optional()
      .default('device_type'),
    sort_order: z
      .enum(['ASC', 'DESC'], {
        error: 'Sort order must be ASC or DESC',
      })
      .optional()
      .default('ASC'),
  }),
});


/**
 * Schema for storeDevice import template download
 */
export const importStoreDeviceTemplateSchema = z.object({
  query: z.object({
    format: z.enum(['csv', 'xlsx']).optional().default('csv'),
  }),
});
