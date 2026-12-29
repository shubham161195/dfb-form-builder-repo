import { z } from 'zod';

import { eventScriptRejection, formCssRejection } from '@application/dynamic-form-builder/form-behavior';

const id = z.string().trim().min(1).max(128);
const code = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .regex(/^[a-z][a-z0-9_-]*$/i)
  .transform((value) => value.toLowerCase());
const validationCode = z.enum([
  'required',
  'minlength',
  'maxlength',
  'min',
  'max',
  'email',
  'url',
  'pattern',
  // ***** Start Form Builder Testing *****
  'integer',
  'phone',
  'tel',
  'mobile',
  // **** End Form Builder Testing ****
]);

const pagination = z.object({
  page: z.coerce.number().int().min(1).default(1),
  per_page: z.coerce.number().int().min(1).max(100).default(20),
  sort: z.enum(['createdAt', 'updatedAt', 'submittedAt', 'name']).default('createdAt'),
  order: z.enum(['asc', 'desc']).default('desc'),
});

const fieldValidation = z.object({
  type: validationCode,
  value: z.unknown().optional(),
  message: z.string().max(500).optional(),
  customMessage: z.string().max(500).optional(),
});

const eventCode = z
  .string()
  .trim()
  .min(3)
  .max(64)
  .regex(/^on[A-Za-z][A-Za-z0-9]*$/, 'Event code must be a React event name such as onChange, onClick, or onBlur.');

const fieldEvent = z.object({
  code: eventCode,
  script: z.string().max(8000).optional().default(''),
});

const formField = z
  .object({
    fieldId: code,
    type: code,
    label: z.string().trim().min(1).max(200),
    required: z.boolean().default(false),
    validations: z.array(fieldValidation).default([]),
    events: z.array(fieldEvent).max(40).optional(),
    parentFieldId: code.optional(),
    optionsLabelKey: z.string().trim().max(100).optional(),
    optionsValueKey: z.string().trim().max(100).optional(),
    optionsApiUrl: z
      .string()
      .trim()
      .min(1)
      .max(2048)
      .refine(
        (url) => /^\/(?!\/)[A-Za-z0-9/_-]+\/?$/.test(url) || /^https?:\/\//i.test(url),
        'Options API URL must be a same-origin path or an absolute http(s) URL for third-party APIs.',
      )
      .optional(),
  })
  .passthrough();

const formSeo = z.object({
  enabled: z.boolean(),
  title: z.string().trim().max(200),
  description: z.string().trim().max(1000),
  keywords: z.string().trim().max(500),
});

const formDefinition = z
  .object({
    formId: z
      .string()
      .trim()
      .max(256)
      .regex(/^[a-zA-Z0-9_-]+$/, 'Form ID must contain only letters, numbers, underscores, or hyphens.')
      .optional(),
    name: z.string().trim().min(1).max(200),
    description: z.string().trim().max(1000).optional(),
    // ***** Start Form Builder Testing *****
    moduleUrl: z
      .string()
      .trim()
      .min(1)
      .max(512)
      .regex(/^\/admin(?:\/[A-Za-z0-9_-]+)+\/?$/, 'Module URL must be an admin page route.'),
    // **** End Form Builder Testing ****
    seo: formSeo.optional(),
    customCss: z.string().max(20000).optional(),
    fields: z.array(formField).max(250),
    createdBy: z.string().trim().max(128).optional(),
  })
  .superRefine((value, context) => {
    if (value.customCss) {
      const cssError = formCssRejection(value.customCss);
      if (cssError) {
        context.addIssue({ code: 'custom', path: ['customCss'], message: cssError });
      }
    }
    const fieldIds = new Set<string>();
    value.fields.forEach((field, index) => {
      if (fieldIds.has(field.fieldId)) {
        context.addIssue({
          code: 'custom',
          path: ['fields', index, 'fieldId'],
          message: `Duplicate fieldId: ${field.fieldId}`,
        });
      }
      fieldIds.add(field.fieldId);
      const seenEvents = new Set<string>();
      (field.events ?? []).forEach((event, eventIndex) => {
        if (seenEvents.has(event.code)) {
          context.addIssue({
            code: 'custom',
            path: ['fields', index, 'events', eventIndex, 'code'],
            message: `Duplicate JavaScript event: ${event.code}`,
          });
        }
        seenEvents.add(event.code);
        const scriptError = eventScriptRejection(event.script ?? '');
        if (scriptError) {
          context.addIssue({
            code: 'custom',
            path: ['fields', index, 'events', eventIndex, 'script'],
            message: scriptError,
          });
        }
      });
    });
  });

export const listInputTypesSchema = z.object({
  query: pagination.extend({ active: z.enum(['true', 'false']).optional() }),
});

export const createInputTypeSchema = z.object({
  body: z.object({
    code,
    label: z.string().trim().min(1).max(200),
    description: z.string().trim().max(1000).optional().default(''),
    icon: z.string().trim().max(100).optional().default(''),
    supportedAttributes: z.array(z.string().trim().min(1).max(100)).max(100).default([]),
    active: z.boolean().default(true),
  }),
});

export const updateInputTypeSchema = z.object({
  params: z.object({ id }),
  // Optional fields only — do not reuse create defaults via `.partial()`, or missing
  // keys would be filled (e.g. description: '', active: true) and wipe stored values.
  body: z
    .object({
      code: code.optional(),
      label: z.string().trim().min(1).max(200).optional(),
      description: z.string().trim().max(1000).optional(),
      icon: z.string().trim().max(100).optional(),
      supportedAttributes: z.array(z.string().trim().min(1).max(100)).max(100).optional(),
      active: z.boolean().optional(),
    })
    .refine((value) => Object.keys(value).length > 0),
});

export const listValidationsSchema = z.object({
  query: pagination.extend({ active: z.enum(['true', 'false']).optional() }),
});

export const createValidationSchema = z.object({
  body: z.object({
    code: validationCode,
    label: z.string().trim().min(1).max(200),
    dataType: z.enum(['string', 'number', 'boolean', 'date', 'array', 'object']),
    configSchema: z.record(z.string(), z.unknown()).default({}),
    message: z.string().trim().min(1).max(500),
    applicableInputTypes: z.array(z.string().trim().min(1).max(100)).default([]),
    active: z.boolean().default(true),
  }),
});

export const listJsEventsSchema = listValidationsSchema;

export const createJsEventSchema = z.object({
  body: z.object({
    code: eventCode,
    label: z.string().trim().min(1).max(200),
    description: z.string().trim().max(1000).optional().default(''),
    applicableInputTypes: z.array(z.string().trim().min(1).max(100)).max(100).default([]),
    active: z.boolean().default(true),
  }),
});

export const updateJsEventSchema = z.object({
  params: z.object({ id }),
  body: z
    .object({
      code: eventCode.optional(),
      label: z.string().trim().min(1).max(200).optional(),
      description: z.string().trim().max(1000).optional(),
      applicableInputTypes: z.array(z.string().trim().min(1).max(100)).max(100).optional(),
      active: z.boolean().optional(),
    })
    .refine((value) => Object.keys(value).length > 0),
});

export const updateValidationSchema = z.object({
  params: z.object({ id }),
  body: z
    .object({
      code: validationCode.optional(),
      label: z.string().trim().min(1).max(200).optional(),
      dataType: z.enum(['string', 'number', 'boolean', 'date', 'array', 'object']).optional(),
      configSchema: z.record(z.string(), z.unknown()).optional(),
      message: z.string().trim().min(1).max(500).optional(),
      applicableInputTypes: z.array(z.string().trim().min(1).max(100)).optional(),
      active: z.boolean().optional(),
    })
    .refine((value) => Object.keys(value).length > 0),
});

export const listFormsSchema = z.object({
  query: pagination.extend({ status: z.enum(['draft', 'published', 'inactive']).optional() }),
});

export const formIdSchema = z.object({ params: z.object({ id }) });

export const updateCatalogStatusSchema = z.object({
  params: z.object({ id }),
  body: z.object({
    status: z.enum(['active', 'inactive']),
  }),
});

export const updateFormStatusSchema = updateCatalogStatusSchema;

export const getFormSchema = formIdSchema.extend({
  query: z.object({ version: z.coerce.number().int().min(1).optional() }),
});

export const createFormSchema = z.object({ body: formDefinition });

export const updateFormSchema = createFormSchema.extend({ params: z.object({ id }) });

export const submitFormSchema = z.object({
  params: z.object({ id }),
  body: z.object({ data: z.record(z.string(), z.unknown()) }),
});

export const listSubmissionsSchema = z.object({
  params: z.object({ id }),
  query: pagination.extend({
    from: z.string().datetime().optional(),
    to: z.string().datetime().optional(),
    version: z.coerce.number().int().min(1).optional(),
  }),
});

export const listAllSubmissionsSchema = z.object({
  query: pagination.extend({
    from: z.string().datetime().optional(),
    to: z.string().datetime().optional(),
    version: z.coerce.number().int().min(1).optional(),
    formId: id.optional(),
  }),
});

export const listAuditLogsSchema = z.object({
  query: pagination
    .extend({
      entityType: z.enum(['input_type', 'validation', 'js_event', 'form']).optional(),
      entityId: id.optional(),
    })
    .superRefine((value, context) => {
      if ((value.entityType && !value.entityId) || (!value.entityType && value.entityId)) {
        context.addIssue({
          code: 'custom',
          path: ['entityId'],
          message: 'entityType and entityId must be provided together.',
        });
      }
    }),
});

export const submissionIdSchema = z.object({
  params: z.object({ id, submissionId: id }),
});

export const lookupFieldOptionsSchema = z.object({
  body: z
    .object({
      url: z.string().trim().max(2048).optional(),
      apiCurl: z.string().trim().max(8000).optional(),
      search: z.string().trim().max(500).optional(),
      searchParam: z.string().trim().max(100).optional(),
      dependsOnValue: z.unknown().optional(),
      dependsOnParam: z.string().trim().max(100).optional(),
      auth: z
        .object({
          type: z.enum(['none', 'bearer', 'jwt', 'api_key', 'custom']).optional(),
          tokenRef: z.string().max(512).optional(),
          refreshTokenRef: z.string().max(512).optional(),
          headerName: z.string().max(100).optional(),
          apiKeyParam: z.string().max(100).optional(),
          headers: z.record(z.string(), z.string()).optional(),
          queryParams: z.record(z.string(), z.string()).optional(),
          body: z.record(z.string(), z.unknown()).optional(),
        })
        .optional(),
    })
    .refine((value) => Boolean(value.url?.trim() || value.apiCurl?.trim()), {
      message: 'url or apiCurl is required',
    }),
});

export type DynamicFormField = z.infer<typeof formField>;
export type FormDefinitionInput = z.infer<typeof formDefinition>;
export type PaginationInput = z.infer<typeof pagination>;
