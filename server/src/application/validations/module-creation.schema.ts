import { z } from 'zod';

const fieldNamePattern = /^[A-Za-z_][A-Za-z0-9_]*$/;
const invalidFieldNameMessage =
  'Field names must start with a letter or underscore and contain only letters, numbers, and underscores';

const fieldDefinitionSchema = z
  .string()
  .min(1, 'Field definition string cannot be empty')
  .superRefine((definition, context) => {
    const name = definition.split(':', 1)[0].trim();
    if (!fieldNamePattern.test(name)) {
      context.addIssue({ code: 'custom', message: invalidFieldNameMessage });
    }
  });

const fieldsStringSchema = z
  .string()
  .min(1, 'fields cannot be empty')
  .superRefine((fields, context) => {
    for (const definition of fields.split(',')) {
      if (!definition.trim()) continue;

      const name = definition.split(':', 1)[0].trim();
      if (!fieldNamePattern.test(name)) {
        context.addIssue({ code: 'custom', message: invalidFieldNameMessage });
      }
    }
  });

/**
 * Helper to convert various casing / spaced strings to camelCase.
 * Examples:
 *   "Employee Management" -> "employeeManagement"
 *   "employee_management" -> "employeeManagement"
 *   "EmployeeManagement"  -> "employeeManagement"
 *   "employee-management" -> "employeeManagement"
 */
export function formatModuleName(name: string): string {
  const trimmed = name.trim();
  const sanitized = trimmed.replace(/[^a-zA-Z0-9\s_-]/g, '');

  if (/[\s_-]/.test(sanitized)) {
    return sanitized
      .replace(/[\s_-]+(.)/g, (_, c) => c.toUpperCase())
      .replace(/^[A-Z]/, (c) => c.toLowerCase());
  }

  return sanitized.charAt(0).toLowerCase() + sanitized.slice(1);
}

/**
 * Allowed field item representations in payload:
 * 1. String: "empName:string" or "empName"
 * 2. Object with name & type: { name: "empName", type: "string" }
 * 3. Object with fieldName & fieldType: { fieldName: "empName", fieldType: "string" }
 * 4. Object with field_name & field_type: { field_name: "empName", field_type: "string" }
 */
export const fieldItemSchema = z.union([
  fieldDefinitionSchema,
  z.object({
    name: z.string().regex(fieldNamePattern, invalidFieldNameMessage),
    type: z.string().optional().default('string'),
    required: z.boolean().optional(),
  }),
  z.object({
    fieldName: z.string().regex(fieldNamePattern, invalidFieldNameMessage),
    fieldType: z.string().optional().default('string'),
    required: z.boolean().optional(),
  }),
  z.object({
    field_name: z.string().regex(fieldNamePattern, invalidFieldNameMessage),
    field_type: z.string().optional().default('string'),
    required: z.boolean().optional(),
  }),
]);

export const moduleCreationSchema = z.object({
  body: z.object({
    module_name: z
      .string()
      .min(2, 'module_name must be at least 2 characters')
      .max(64, 'module_name cannot exceed 64 characters'),
    form_id: z.string().trim().min(1).optional(),
    fields: z.union([
      z.array(fieldItemSchema).min(1, 'At least one field is required in fields array'),
      fieldsStringSchema,
    ]),
    replace_active_job: z.boolean().optional(),
  }),
});

export const moduleCreationJobSchema = z.object({
  params: z.object({ jobId: z.string().regex(/^[0-9a-f-]{36}$/i) }),
});

export const moduleCreationExistsSchema = z.object({
  query: z.object({
    module_name: z.string().trim().min(2).max(64),
  }),
});

export const moduleCreationStatusSchema = z.object({
  query: z
    .object({
      module_name: z.string().trim().min(2).max(64).optional(),
      form_id: z.string().trim().min(1).optional(),
    })
    .refine((query) => Boolean(query.module_name || query.form_id), {
      message: 'Either module_name or form_id is required',
    }),
});

export type ModuleCreationInput = z.infer<typeof moduleCreationSchema>['body'];
export type FieldItem = z.infer<typeof fieldItemSchema>;

/**
 * Normalizes input fields into:
 * 1. rawFieldsString: "empName:string,empEmail:string"
 * 2. normalizedArray: [ { name: "empName", type: "string" }, ... ]
 */
export function normalizeFields(fields: ModuleCreationInput['fields']): {
  rawFieldsString: string;
  normalizedArray: Array<{ name: string; type: string; required: boolean }>;
} {
  const normalizedArray: Array<{ name: string; type: string; required: boolean }> = [];

  if (typeof fields === 'string') {
    const parts = fields.split(',').map((p) => p.trim()).filter(Boolean);
    for (const part of parts) {
      const [fName, fType = 'string'] = part.split(':').map((s) => s.trim());
      if (fName) {
        normalizedArray.push({ name: fName, type: fType || 'string', required: true });
      }
    }
  } else if (Array.isArray(fields)) {
    for (const item of fields) {
      if (typeof item === 'string') {
        const [fName, fType = 'string'] = item.split(':').map((s) => s.trim());
        if (fName) {
          normalizedArray.push({ name: fName, type: fType || 'string', required: true });
        }
      } else if (typeof item === 'object' && item !== null) {
        const name =
          (item as any).name ??
          (item as any).fieldName ??
          (item as any).field_name;
        const type =
          (item as any).type ??
          (item as any).fieldType ??
          (item as any).field_type ??
          'string';
        const required = (item as any).required ?? true;
        if (name) {
          normalizedArray.push({
            name: String(name).trim(),
            type: String(type).trim() || 'string',
            required: Boolean(required),
          });
        }
      }
    }
  }

  const rawFieldsString = normalizedArray
    .map((f) => `${f.name}:${f.type || 'string'}`)
    .join(',');

  return { rawFieldsString, normalizedArray };
}
