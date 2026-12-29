import { z } from 'zod'
import { FILE_RULE_MESSAGE_KEYS, VALIDATION_MESSAGES, type FileValidationRule } from '@/forms/validationMessages'
import { FILE_ACCEPT_REGISTRY, FILE_EXTENSION_MIME_MAP } from '@/forms/fileAcceptRegistry'
import { VALIDATION_REGISTRY } from '@/forms/validationRegistry'
import { normalizeTableRows, tableColumnKey } from '@/forms/tableFieldUtils'
import type {
  DynamicFieldConfig,
  DynamicUploadedFile,
  DynamicValidationConfig,
} from '@/forms/dynamicFormTypes'
import { isMultiSelectType, isUploadFieldType } from '@/forms/uploadFieldKinds'

type MessageParams = Record<string, string | number>

function applyMessageParams(template: string, params?: MessageParams): string {
  if (!params) return template
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    params[key] !== undefined && params[key] !== null ? String(params[key]) : `{${key}}`,
  )
}

/** Treats `""`, null, NaN, and ≤0 as “not set” so the API can omit size limits cleanly. */
export function normalizeOptionalByteSize(value: unknown): number | undefined {
  if (value === undefined || value === null || value === '') return undefined
  const n = typeof value === 'number' ? value : Number(String(value).trim())
  if (!Number.isFinite(n) || n <= 0) return undefined
  return n
}

/**
 * Resolves a validation failure message in priority order:
 * 1. rule-specific `ruleMessages`
 * 2. inline `customErrorMessage`
 * 3. for file rules — catalog entry from FILE_RULE_MESSAGE_KEYS (or type/acceptKey for accept failures)
 * 4. field-level `messageKey`
 * 5. caller `fallback`
 */
// ***** Start Form Builder Testing *****
function isFileValidationRule(ruleKey: string): ruleKey is FileValidationRule {
  return Object.prototype.hasOwnProperty.call(FILE_RULE_MESSAGE_KEYS, ruleKey)
}

function resolveMessage(
  validations: DynamicValidationConfig,
  field: DynamicFieldConfig,
  fallback: string,
  ruleKey?: string,
  params?: MessageParams,
): string {
  const ruleMessage = ruleKey ? validations.ruleMessages?.[ruleKey] : undefined
  if (ruleMessage) {
    return applyMessageParams(ruleMessage, params)
  }

  if (validations.customErrorMessage) {
    return applyMessageParams(validations.customErrorMessage, params)
  }

  let messageKey = validations.messageKey

  if (ruleKey && field.type === 'file' && isFileValidationRule(ruleKey)) {
    if (ruleKey === 'accept') {
      const category = (validations.type || validations.acceptKey || '').trim()
      if (category && VALIDATION_MESSAGES[category]) {
        messageKey = category
      } else if (category && VALIDATION_MESSAGES[`${category}File`]) {
        messageKey = `${category}File`
      } else {
        messageKey = FILE_RULE_MESSAGE_KEYS.accept
      }
    } else {
      messageKey = FILE_RULE_MESSAGE_KEYS[ruleKey]
    }
  }

  if (messageKey) {
    const message = VALIDATION_MESSAGES[messageKey]
    if (message) {
      return applyMessageParams(message, params)
    }
    if (process.env.NODE_ENV !== 'production') {
      console.warn(
        `[dynamicForm] field "${field.name}" references messageKey "${messageKey}", which is missing from VALIDATION_MESSAGES — falling back to the default message.`,
      )
    }
  }

  return applyMessageParams(fallback, params)
}
// **** End Form Builder Testing ****

/** Parses API `acceptedFormats` (`"jpg, png"` or `["jpg","png"]`) into dropzone accept tokens. */
export function parseAcceptedFormats(acceptedFormats: string | string[]): string[] {
  const raw = Array.isArray(acceptedFormats)
    ? acceptedFormats
    : acceptedFormats.split(/[,|;]+/)

  const tokens = new Set<string>()

  for (const part of raw) {
    const trimmed = part.trim().toLowerCase()
    if (!trimmed) continue

    // Already a MIME type
    if (trimmed.includes('/')) {
      tokens.add(trimmed)
      continue
    }

    const ext = trimmed.replace(/^\./, '')
    tokens.add(`.${ext}`)
    for (const mime of FILE_EXTENSION_MIME_MAP[ext] ?? []) {
      tokens.add(mime)
    }
  }

  return Array.from(tokens)
}

/**
 * Resolves the effective accept list for a file field:
 * 1. `acceptedFormats` (when non-empty) — explicit API list
 * 2. `type` preset from FILE_ACCEPT_REGISTRY (e.g. `image`)
 * 3. legacy `accept` / `acceptKey`
 * 4. undefined — accept any file type
 */
export function resolveFileAccept(validations?: DynamicValidationConfig): string[] | undefined {
  if (!validations) return undefined

  const formats = validations.acceptedFormats
  const hasFormats =
    (typeof formats === 'string' && formats.trim().length > 0) ||
    (Array.isArray(formats) && formats.some((item) => String(item).trim().length > 0))

  if (hasFormats && formats) {
    const parsed = parseAcceptedFormats(formats)
    return parsed.length ? parsed : undefined
  }

  const category = validations.type?.trim().toLowerCase() || validations.acceptKey?.trim()
  if (category) {
    if (category === 'any' || category === 'all' || category === '*') {
      return undefined
    }
    const preset = FILE_ACCEPT_REGISTRY[category] ?? FILE_ACCEPT_REGISTRY[`${category}file`]
    if (preset?.length) {
      return preset
    }
    if (process.env.NODE_ENV !== 'production') {
      console.warn(
        `[dynamicForm] file type "${category}" is missing from FILE_ACCEPT_REGISTRY — accept filtering will not be applied.`,
      )
    }
    return undefined
  }

  if (validations.accept?.length) {
    return validations.accept
  }

  return undefined
}

function formatByteSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function fileMatchesAccept(file: Pick<DynamicUploadedFile, 'name' | 'type'>, accept: string[]): boolean {
  const name = file.name.toLowerCase()
  const type = (file.type || '').toLowerCase()

  return accept.some((rule) => {
    const normalized = rule.trim().toLowerCase()
    if (!normalized) return false
    if (normalized.startsWith('.')) return name.endsWith(normalized)
    if (normalized.endsWith('/*')) return type.startsWith(normalized.slice(0, -1))
    return type === normalized
  })
}

function getImageDimensions(src: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    if (typeof Image === 'undefined') {
      reject(new Error('Image API unavailable'))
      return
    }
    const img = new Image()
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight })
    img.onerror = () => reject(new Error('Failed to load image'))
    img.src = src
  })
}

const uploadedFileSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1),
  type: z.string().min(1),
  size: z.number().nonnegative().optional(),
  url: z.string().optional(),
  previewUrl: z.string().optional(),
  progress: z.number().min(0).max(100).optional(),
  status: z.enum(['uploading', 'success', 'error']),
  errorMessage: z.string().optional(),
})


function buildFieldSchema(
  field: DynamicFieldConfig,
  registry: Record<string, string> = VALIDATION_REGISTRY,
): z.ZodTypeAny {
  const validations = field.validations ?? {}
  const requiredMessage = resolveMessage(validations, field, `${field.label} is required`, 'required')
  const invalidMessage = resolveMessage(validations, field, `${field.label} is invalid`)
  const activePattern = validations.patternKey ? registry[validations.patternKey] : validations.pattern

  // A patternKey with no matching registry entry silently validates as "anything passes"
  // instead of erroring, which hides a typo or a stale key. Surface it loudly in dev instead of
  // failing silently in production forms.
  if (validations.patternKey && !(validations.patternKey in registry) && process.env.NODE_ENV !== 'production') {
    console.warn(
      `[dynamicForm] field "${field.name}" references patternKey "${validations.patternKey}", which is missing from VALIDATION_REGISTRY — that pattern will not be enforced.`,
    )
  }

  if (field.type === 'field-array') {
    const itemSchema = field.subFields?.length
      ? z.object(
          field.subFields.reduce<Record<string, z.ZodTypeAny>>((acc, subField) => {
            acc[subField.name] = buildFieldSchema(subField, registry)
            return acc
          }, {}),
        )
      : z.object({})

    let schema = z.array(itemSchema)

    if (validations.required) {
      schema = schema.min(1, requiredMessage)
    }

    return schema
  }

  if (field.type === 'table') {
    const keys = (field.tableColumns ?? []).map(tableColumnKey).filter(Boolean)
    const rowSchema = keys.length > 0
      ? z.object(
          keys.reduce<Record<string, z.ZodString>>((acc, key) => {
            acc[key] = z.string()
            return acc
          }, {}),
        )
      : z.record(z.string(), z.string())
    let schema = z.array(rowSchema)
    if (validations.required) {
      schema = schema.min(1, requiredMessage)
    }
    return schema
  }

  if (field.type === 'sku-menu-card') {
    const itemSchema = z.object({
      sku_id: z.string().min(1),
      sku_name: z.string().optional(),
      sku_type: z.array(z.object({ name: z.string(), price: z.coerce.number() })),
    })

    let schema = z.array(itemSchema)

    if (validations.required) {
      schema = schema.min(1, requiredMessage)
    }

    return schema
  }

  if (field.type === 'checkbox' && field.options?.length) {
    let schema = z.array(z.string())

    if (validations.required) {
      schema = schema.min(1, requiredMessage)
    }

    // ***** Start Form Builder Testing_5_11 *****
    return z.preprocess((value) => value === '' || value === null || value === undefined ? [] : value, schema)
    // **** End Form Builder Testing_5_11 ****
  }

  if (field.type === 'checkbox' || field.type === 'switch') {
    let schema: z.ZodTypeAny = z.boolean()

    if (validations.required) {
      schema = schema.refine((val) => val === true, { message: requiredMessage })
    }

    // ***** Start Form Builder Testing_5_11 *****
    return z.preprocess((value) => value === '' || value === null || value === undefined ? false : value, schema)
    // **** End Form Builder Testing_5_11 ****
  }

  if (field.type === 'hidden') {
    return z.union([z.string(), z.number(), z.null()]).optional()
  }

  if (isUploadFieldType(field.type)) {
    const acceptList = resolveFileAccept(validations)
    const maxSize = normalizeOptionalByteSize(validations.maxSize)
    const minSize = normalizeOptionalByteSize(validations.minSize)

    // Form value only receives `status: 'success'` files from FileDropzone.
    const schema = z.array(uploadedFileSchema).superRefine(async (files, ctx) => {
      if (validations.required && files.length === 0) {
        ctx.addIssue({
          code: 'custom',
          message: resolveMessage(validations, field, `${field.label} is required`, 'required'),
        })
        return
      }

      if (validations.maxFiles !== undefined && files.length > validations.maxFiles) {
        ctx.addIssue({
          code: 'custom',
          message: resolveMessage(
            validations,
            field,
            `${field.label} allows at most {maxFiles} file(s)`,
            'maxFiles',
            { maxFiles: validations.maxFiles },
          ),
        })
      }

      for (let index = 0; index < files.length; index += 1) {
        const file = files[index]
        if (file.status !== 'success') continue

        if (maxSize !== undefined && (file.size ?? 0) > maxSize) {
          ctx.addIssue({
            code: 'custom',
            path: [index],
            message: resolveMessage(
              validations,
              field,
              `File must be smaller than {maxSize}`,
              'maxSize',
              { maxSize: formatByteSize(maxSize), fileName: file.name },
            ),
          })
        }

        if (minSize !== undefined && (file.size ?? 0) < minSize) {
          ctx.addIssue({
            code: 'custom',
            path: [index],
            message: resolveMessage(
              validations,
              field,
              `File must be at least {minSize}`,
              'minSize',
              { minSize: formatByteSize(minSize), fileName: file.name },
            ),
          })
        }

        if (acceptList?.length && !fileMatchesAccept(file, acceptList)) {
          ctx.addIssue({
            code: 'custom',
            path: [index],
            message: resolveMessage(validations, field, 'File type is not allowed', 'accept', {
              fileName: file.name,
            }),
          })
        }

        const needsDimensions =
          file.type.startsWith('image/') &&
          Boolean(file.url) &&
          (validations.maxWidth !== undefined ||
            validations.maxHeight !== undefined ||
            validations.minWidth !== undefined ||
            validations.minHeight !== undefined)

        if (!needsDimensions || !file.url) continue

        try {
          const { width, height } = await getImageDimensions(file.url)

          if (validations.maxWidth !== undefined && width > validations.maxWidth) {
            ctx.addIssue({
              code: 'custom',
              path: [index],
              message: resolveMessage(
                validations,
                field,
                'Image width must not exceed {maxWidth}px',
                'maxWidth',
                { maxWidth: validations.maxWidth, width, fileName: file.name },
              ),
            })
          }

          if (validations.maxHeight !== undefined && height > validations.maxHeight) {
            ctx.addIssue({
              code: 'custom',
              path: [index],
              message: resolveMessage(
                validations,
                field,
                'Image height must not exceed {maxHeight}px',
                'maxHeight',
                { maxHeight: validations.maxHeight, height, fileName: file.name },
              ),
            })
          }

          if (validations.minWidth !== undefined && width < validations.minWidth) {
            ctx.addIssue({
              code: 'custom',
              path: [index],
              message: resolveMessage(
                validations,
                field,
                'Image width must be at least {minWidth}px',
                'minWidth',
                { minWidth: validations.minWidth, width, fileName: file.name },
              ),
            })
          }

          if (validations.minHeight !== undefined && height < validations.minHeight) {
            ctx.addIssue({
              code: 'custom',
              path: [index],
              message: resolveMessage(
                validations,
                field,
                'Image height must be at least {minHeight}px',
                'minHeight',
                { minHeight: validations.minHeight, height, fileName: file.name },
              ),
            })
          }
        } catch {
          ctx.addIssue({
            code: 'custom',
            path: [index],
            message: resolveMessage(
              validations,
              field,
              'File could not be validated as an image',
              'imageInvalid',
              { fileName: file.name },
            ),
          })
        }
      }
    })

    // ***** Start Form Builder Testing_5_11 *****
    return z.preprocess((value) => value === '' || value === null || value === undefined ? [] : value, schema)
    // **** End Form Builder Testing_5_11 ****
  }

  if (isMultiSelectType(field.type)) {
    let schema = z.array(z.string())

    if (validations.required) {
      schema = schema.min(1, { message: requiredMessage })
    }

    // ***** Start Form Builder Testing_5_11 *****
    return z.preprocess((value) => value === '' || value === null || value === undefined ? [] : value, schema)
    // **** End Form Builder Testing_5_11 ****
  }

  if (field.type === 'color') {
    // ***** Start Form Builder Testing_5_11 *****
    let schema = z.string().trim()
    if (validations.required) {
      schema = schema.min(1, requiredMessage)
    }
    return schema.refine((value) => value === '' || /^#[0-9A-Fa-f]{6}$/i.test(value), invalidMessage)
    // **** End Form Builder Testing_5_11 ****
  }

  // ***** Start Form Builder Testing *****
  if (field.type === 'rating' || field.type === 'number' || field.type === 'range' || field.type === 'stepper') {
    const isRating = field.type === 'rating'
    const min = validations.min ?? (isRating ? (validations.required ? 1 : 0) : undefined)
    const max = validations.max ?? (isRating ? 5 : undefined)
    const numericMessage = resolveMessage(validations, field, invalidMessage, 'number')
    let schema: z.ZodTypeAny = z.preprocess(
      (value) => value === '' || value === null || value === undefined ? undefined : value,
      z.coerce.number({ message: numericMessage }).optional(),
    )

    if (validations.required) {
      schema = schema.refine((value) => value !== undefined, { message: requiredMessage })
    }
    if (validations.integer) {
      schema = schema.refine(
        (value) => value === undefined || Number.isInteger(value),
        { message: resolveMessage(validations, field, invalidMessage, 'integer') },
      )
    }
    if (min !== undefined) {
      schema = schema.refine(
        (value) => value === undefined || (typeof value === 'number' && value >= min),
        { message: resolveMessage(validations, field, invalidMessage, 'min') },
      )
    }
    if (max !== undefined) {
      schema = schema.refine(
        (value) => value === undefined || (typeof value === 'number' && value <= max),
        { message: resolveMessage(validations, field, invalidMessage, 'max') },
      )
    }
    return schema
  }
  // **** End Form Builder Testing ****

  let schema = z.string().trim()

  if (validations.required) {
    schema = schema.min(1, requiredMessage)
  }

  // ***** Start Form Builder Testing *****
  if (validations.minLength !== undefined) {
    // ***** Start Form Builder Testing_5_11 *****
    schema = schema.refine(
      (value) => value === '' || value.length >= validations.minLength!,
      {
        message: resolveMessage(
        validations,
        field,
        `${field.label} must be at least ${validations.minLength} characters`,
        'minLength',
      ),
      },
    )
    // **** End Form Builder Testing_5_11 ****
  }

  if (validations.maxLength !== undefined) {
    // ***** Start Form Builder Testing_5_11 *****
    schema = schema.refine(
      (value) => value === '' || value.length <= validations.maxLength!,
      {
        message: resolveMessage(
        validations,
        field,
        `${field.label} must be at most ${validations.maxLength} characters`,
        'maxLength',
      ),
      },
    )
    // **** End Form Builder Testing_5_11 ****
  }
  // **** End Form Builder Testing ****

  if (activePattern) {
    try {
      // ***** Start Form Builder Testing_5_11 *****
      const pattern = new RegExp(activePattern)
      schema = schema.refine(
        (value) => value === '' || pattern.test(value),
        {
          message: resolveMessage(validations, field, invalidMessage, validations.patternKey ?? 'pattern'),
        },
      )
      // **** End Form Builder Testing_5_11 ****
    } catch {
      // ignore invalid regex from schema/registry
    }
  }

  return schema
}

export function generateZodSchema(fields: DynamicFieldConfig[], registry: Record<string, string> = VALIDATION_REGISTRY) {
  const shape = fields.reduce<Record<string, z.ZodTypeAny>>((acc, field) => {
    acc[field.name] = buildFieldSchema(field, registry)
    return acc
  }, {})

  return z.object(shape)
}

function getFallbackDefault(field: DynamicFieldConfig) {
  if (field.type === 'checkbox' && field.options?.length) return []
  if (field.type === 'checkbox' || field.type === 'switch') return false
  if (isMultiSelectType(field.type)) return []
  if (field.type === 'color') return '#000000'
  if (field.type === 'number' || field.type === 'range' || field.type === 'stepper') return undefined
  if (field.type === 'rating') return 0
  if (isUploadFieldType(field.type)) return []
  if (field.type === 'hidden') return ''
  return ''
}

const STORED_FILE_URL = /^(https?:\/\/|\/|data:)/i
const IMAGE_FILE_URL = /\.(?:avif|bmp|gif|heic|heif|ico|jpe?g|png|svg|tiff?|webp)(?:[?#]|$)/i

function prefersImagePreview(field: DynamicFieldConfig): boolean {
  if (field.type === 'multi-image') return true
  const acceptedFormats = resolveFileAccept(field.validations) ?? []
  return acceptedFormats.some((format) => format.toLowerCase().startsWith('image/') || IMAGE_FILE_URL.test(format.trim()))
}

function storedItemToFile(item: unknown, preferImage: boolean): DynamicUploadedFile | null {
  if (typeof item === 'string') {
    const url = item.trim()
    if (!url || !STORED_FILE_URL.test(url)) return null
    const name = url.split(/[/?#]/).filter(Boolean).pop() ?? 'file'
    const isImage = preferImage || IMAGE_FILE_URL.test(url)
    return { name, type: isImage ? 'image/*' : 'application/octet-stream', url, status: 'success' }
  }

  if (!item || typeof item !== 'object' || Array.isArray(item)) return null
  const record = item as Record<string, unknown>
  const rawUrl = typeof record.url === 'string' ? record.url : typeof record.image === 'string' ? record.image : ''
  const url = rawUrl.trim()
  if (!url || !STORED_FILE_URL.test(url)) return null
  const declaredType = typeof record.type === 'string' ? record.type : ''
  const isImage = preferImage || declaredType.startsWith('image/') || IMAGE_FILE_URL.test(url)
  const name = typeof record.name === 'string' && record.name.trim()
    ? record.name
    : url.split(/[/?#]/).filter(Boolean).pop() ?? 'file'
  return {
    ...(record.id === undefined || record.id === null || record.id === '' ? {} : { id: String(record.id) }),
    name,
    type: isImage ? (declaredType.startsWith('image/') ? declaredType : 'image/*') : (declaredType || 'application/octet-stream'),
    url,
    status: 'success',
  }
}

function filesFromStoredValue(value: unknown, preferImage: boolean): DynamicUploadedFile[] | undefined {
  if (value == null || value === '') return []
  const items = Array.isArray(value) ? value : [value]
  const files: DynamicUploadedFile[] = []
  for (const item of items) {
    if (item == null || item === '') continue
    const file = storedItemToFile(item, preferImage)
    if (!file) return undefined
    files.push(file)
  }
  return files
}

function buildPersistedFileValue(field: DynamicFieldConfig, value: unknown): unknown {
  if (!isUploadFieldType(field.type)) return value
  return filesFromStoredValue(value, prefersImagePreview(field)) ?? value
}

export function buildDefaultValues(fields: DynamicFieldConfig[], initialData?: Record<string, unknown> | null) {
  return fields.reduce<Record<string, unknown>>((acc, field) => {
    if (field.type === 'field-array' || field.type === 'sku-menu-card') {
      acc[field.name] = initialData?.[field.name] ?? field.value ?? []
      return acc
    }

    if (field.type === 'table') {
      const columns = field.tableColumns ?? []
      const stored = initialData?.[field.name]
        ?? (field.name === 'table' ? initialData?.tableData : undefined)
      acc[field.name] = normalizeTableRows(columns, stored)
      return acc
    }

    const value = initialData?.[field.name] ?? field.value ?? field.defaultValue ?? getFallbackDefault(field)
    if (field.type === 'select' || field.type === 'cascading_select') {
      acc[field.name] = value === '' ? '' : String(value)
      return acc
    }
    if (isMultiSelectType(field.type) && Array.isArray(value)) {
      acc[field.name] = value.map(String)
      return acc
    }
    // ***** Start Form Builder Testing_5_11 *****
    if (field.type === 'checkbox') {
      if (field.options?.length) {
        acc[field.name] = Array.isArray(value)
          ? value.map(String)
          : value === '' || value === null || value === undefined
            ? []
            : [String(value)]
      } else {
        acc[field.name] = value === '' || value === null || value === undefined ? false : value
      }
      return acc
    }
    if (isUploadFieldType(field.type) && (value === '' || value === null || value === undefined)) {
      acc[field.name] = []
      return acc
    }
    if (isMultiSelectType(field.type) && (value === '' || value === null || value === undefined)) {
      acc[field.name] = []
      return acc
    }
    if (field.type === 'color' && (value === '' || value === null || value === undefined)) {
      acc[field.name] = '#000000'
      return acc
    }
    // **** End Form Builder Testing_5_11 ****
    acc[field.name] = buildPersistedFileValue(field, value)
    return acc
  }, {})
}

export function isFieldRequired(field: DynamicFieldConfig): boolean {
  return Boolean(field.validations?.required)
}

/**
 * Whether `field` should be rendered/validated given the current value of the field its
 * `visibleWhen` rule (if any) depends on. `driverValues` only needs to carry the driver
 * fields' values, not the whole form.
 */
export function isFieldVisible(field: DynamicFieldConfig, driverValues: Record<string, unknown>): boolean {
  const rule = field.visibleWhen
  if (!rule) {
    return true
  }

  const actual = driverValues[rule.field]

  if (rule.equals !== undefined) {
    return actual === rule.equals
  }
  if (rule.notEquals !== undefined) {
    return actual !== rule.notEquals
  }
  if (rule.in !== undefined) {
    return rule.in.includes(actual)
  }

  return true
}

export function getFieldNumberBounds(field: DynamicFieldConfig): { min?: number; max?: number } {
  return {
    min: field.validations?.min,
    max: field.validations?.max,
  }
}

const NON_DATA_FIELD_TYPES = new Set<DynamicFieldConfig['type']>([
  'submit',
  'reset',
  'button',
  'hidden',
])

/** Whether a schema-driven listing (useDynamicColumns) should render this field as a column. */
export function isFieldListable(field: DynamicFieldConfig): boolean {
  if (NON_DATA_FIELD_TYPES.has(field.type)) {
    return false
  }
  if (field.showInList === false) {
    return false
  }
  return true
}
