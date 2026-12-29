import { Prisma } from '@prisma/client';

const MAPPED_STORE_MASTER_KEYS = new Set([
  'store_type', 'storeType',
  'store_id', 'storeId',
  'store_name', 'storeName',
  'store_owner_name', 'storeOwnerName',
  'bl_code', 'blCode',
  'email', 'phone',
  'time_zone', 'timeZone',
  'store_format', 'storeFormat',
  'opening_time', 'openingTime',
  'closing_time', 'closingTime',
  'gst_number', 'gstNumber',
  'fssai_number', 'fssaiNumber',
  'fssai_document', 'fssaiDocument',
  'compliance_documents', 'complianceDocuments',
  'pincode',
  'state', 'state_id',
  'district', 'district_id',
  'city', 'city_id',
  'address',
  'pricing_group', 'pricingGroup',
  'loyalty_eligibility', 'loyaltyEligibility',
  'allowed_devices', 'allowedDevices',
  'central_supplier', 'centralSupplier',
  'local_inventory_list', 'localInventoryList',
  'deactivation_document', 'deactivationDocument',
  'status',
  'form_values', 'formValues',
  'id',
]);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function storedText(value: unknown): string | undefined {
  if (typeof value !== 'string' && typeof value !== 'number' && typeof value !== 'boolean') return undefined;
  const text = String(value).trim();
  return text || undefined;
}

/** Keeps store keys for form fields that were added after the module columns were generated. */
export function resolveFormValues(data: object): Prisma.InputJsonObject | undefined {
  const record = data as Record<string, unknown>;
  if (isPlainObject(record.formValues)) return record.formValues as Prisma.InputJsonObject;
  if (isPlainObject(record.form_values)) return record.form_values as Prisma.InputJsonObject;

  const hasExtraKey = Object.keys(record).some((key) => !MAPPED_STORE_MASTER_KEYS.has(key));
  if (!hasExtraKey) return undefined;

  const extras: Prisma.InputJsonObject = {};
  for (const [key, value] of Object.entries(record)) {
    if (MAPPED_STORE_MASTER_KEYS.has(key)) continue;
    const text = storedText(value);
    if (text) extras[key] = text;
  }
  return extras;
}

export function readStoredFormValues(value: unknown): Record<string, string> {
  if (!isPlainObject(value)) return {};
  const result: Record<string, string> = {};
  for (const [key, item] of Object.entries(value)) {
    const text = storedText(item);
    if (text) result[key] = text;
  }
  return result;
}
