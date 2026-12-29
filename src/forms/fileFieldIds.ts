import type { DynamicFieldConfig, DynamicUploadedFile } from '@/forms/dynamicFormTypes'
import { isMultiImageType } from '@/forms/uploadFieldKinds'
import { imageLibraryService, toDynamicUploadedFile } from '@/services/imageLibraryService'
import { resolveUploadedImageSrc } from '@/forms/uploadedFileUrl'

function isUploadedFileArray(value: unknown): value is DynamicUploadedFile[] {
  return Array.isArray(value)
}

function looksLikeUrl(value: string): boolean {
  return value.startsWith('http://') || value.startsWith('https://') || value.startsWith('/')
}

/** First successful upload id from a file-field value (array or already-scalar id — not a URL). */
export function getUploadedFileId(value: unknown): string | null {
  if (value === undefined || value === null || value === '') return null

  if (typeof value === 'string' || typeof value === 'number') {
    const id = String(value).trim()
    if (!id || looksLikeUrl(id)) return null
    return id
  }

  if (!isUploadedFileArray(value)) return null

  const success = value.find((file) => file.status === 'success' && file.id)
  return success?.id ? String(success.id) : null
}

/** Image URL from a file-field value (uploaded row, or scalar URL already on the wire). */
export function getUploadedFileUrl(value: unknown): string | null {
  if (value === undefined || value === null || value === '') return null

  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!trimmed) return null
    return looksLikeUrl(trimmed) ? trimmed : null
  }

  if (!isUploadedFileArray(value)) return null

  const success = value.find((file) => file.status === 'success' && file.url)
  return success?.url ? String(success.url) : null
}

/**
 * File fields that declare an `idField` (submit maps file arrays → id + url scalars).
 */
export function getFileFieldsWithId(fields: DynamicFieldConfig[]): DynamicFieldConfig[] {
  return fields.filter((field) => field.type === 'file' && Boolean(field.idField))
}

/**
 * File fields that can hydrate on edit: need `idField` + real `fetchUrl` from form JSON.
 */
export function getFileFieldsWithFetch(fields: DynamicFieldConfig[]): DynamicFieldConfig[] {
  return fields.filter((field) => field.type === 'file' && Boolean(field.idField) && Boolean(field.fetchUrl))
}

/**
 * Build a resource path from form JSON `fetchUrl` / `deleteUrl` + stored id.
 * - `/image-libraries` → `/image-libraries/1`
 * - `/image-libraries/{id}` → `/image-libraries/1`
 */
export function buildResourceUrl(baseUrl: string, id: string): string {
  const trimmed = baseUrl.trim()
  if (!trimmed) {
    throw new Error('Resource url is empty')
  }

  if (trimmed.includes('{id}')) {
    return trimmed.replaceAll('{id}', encodeURIComponent(id))
  }

  return `${trimmed.replace(/\/$/, '')}/${encodeURIComponent(id)}`
}

/** @deprecated Prefer buildResourceUrl — same behavior for fetch paths. */
export function buildFetchUrl(fetchUrl: string, id: string): string {
  return buildResourceUrl(fetchUrl, id)
}

/** True when the row's id came from the server (not a local `file-…` client id). */
export function isServerUploadedFileId(id: string | undefined): boolean {
  if (!id) return false
  return !id.startsWith('file-')
}

/** DELETE `{deleteUrl}/{id}` for a successfully uploaded file (schema-driven). */
export async function deleteUploadedFileByUrl(deleteUrl: string, id: string): Promise<void> {
  const path = buildResourceUrl(deleteUrl, id)
  await imageLibraryService.removeByPath(path)
}

/**
 * Edit/pre-populate: for every file field with `idField` + `fetchUrl`, call
 * GET `{fetchUrl}/{id}` (or reuse a stored image URL) and fill FileDropzone.
 */
export function compactUploadedFiles(value: unknown): Array<{ id?: string; url: string; name: string; type: string }> | undefined {
  if (!Array.isArray(value)) return undefined
  const rows = value.filter((item): item is DynamicUploadedFile => Boolean(item) && typeof item === 'object')
  if (rows.length !== value.length) return undefined
  if (!rows.every((item) => typeof item.status === 'string' && typeof item.name === 'string')) return undefined
  return rows
    .filter((file) => file.status === 'success' && typeof file.url === 'string' && Boolean(file.url))
    .map((file) => ({
      ...(file.id ? { id: String(file.id) } : {}),
      url: file.url as string,
      name: file.name,
      type: file.type,
    }))
}

async function hydrateMultiImageIds(
  fields: DynamicFieldConfig[],
  next: Record<string, unknown>,
): Promise<void> {
  const imageFields = fields.filter((field) => isMultiImageType(field.type) && Boolean(field.fetchUrl))
  await Promise.all(imageFields.map(async (field) => {
    const value = next[field.name]
    if (!Array.isArray(value) || value.length === 0) return
    const ids = value.every((item) => (
      (typeof item === 'string' || typeof item === 'number') && !looksLikeUrl(String(item).trim())
    ))
      ? value.map((item) => String(item).trim()).filter(Boolean)
      : []
    if (ids.length === 0) return

    next[field.name] = await Promise.all(ids.map(async (id) => {
      const record = await imageLibraryService.getByPath(buildResourceUrl(field.fetchUrl!, id))
      return toDynamicUploadedFile(record, field.name)
    }))
  }))
}

export async function hydrateFileFieldsFromIds(
  fields: DynamicFieldConfig[],
  values: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  const next = { ...values }
  await hydrateMultiImageIds(fields, next)
  const fileFields = getFileFieldsWithFetch(fields)

  if (fileFields.length === 0) return next

  await Promise.all(
    fileFields.map(async (field) => {
      const idField = field.idField!
      const fetchUrl = field.fetchUrl!
      const id = getUploadedFileId(next[idField]) ?? getUploadedFileId(next[field.name])
      const storedUrl = getUploadedFileUrl(next[field.name])

      if (!id && !storedUrl) {
        next[field.name] = []
        next[idField] = ''
        return
      }

      if (isUploadedFileArray(next[field.name])) {
        const files = next[field.name] as DynamicUploadedFile[]
        const hasPreview = files.some((file) => file.status === 'success' && file.url)
        if (hasPreview) {
          if (id) next[idField] = id
          return
        }
      }

      // Submit payload already has the image URL — rebuild the dropzone row without a round-trip
      // when we also have the library id.
      if (id && storedUrl) {
        const resolved = resolveUploadedImageSrc(storedUrl) || storedUrl
        next[field.name] = [
          {
            id,
            url: resolved,
            name: resolved.split('/').pop()?.split('?')[0] || field.name,
            type: 'image/*',
            status: 'success',
          } satisfies DynamicUploadedFile,
        ]
        next[idField] = id
        return
      }

      if (!id) {
        next[field.name] = []
        next[idField] = ''
        return
      }

      const path = buildResourceUrl(fetchUrl, id)
      const record = await imageLibraryService.getByPath(path)
      const uploaded = toDynamicUploadedFile(record, field.name)
      next[field.name] = [uploaded]
      next[idField] = String(uploaded.id ?? id)
    }),
  )

  return next
}

/**
 * On submit, convert file UI values to the scalar fields declared by the form:
 * library ids for fields with `idField`, or uploaded URLs for standalone file fields.
 */
export function mapFileFieldsForSubmit(
  fields: DynamicFieldConfig[],
  values: Record<string, unknown>,
): Record<string, unknown> {
  const next = { ...values }

  for (const field of fields) {
    if (field.type !== 'multi-image' && field.type !== 'multi-file') continue
    const compact = compactUploadedFiles(next[field.name])
    if (compact) next[field.name] = compact
  }

  for (const field of fields.filter((candidate) => candidate.type === 'file')) {
    const rawValue = next[field.name]
    if (!field.idField) {
      if (Array.isArray(rawValue)) {
        const url = getUploadedFileUrl(rawValue)
        if (url) {
          next[field.name] = url
        } else {
          delete next[field.name]
        }
      }
      continue
    }

    const idField = field.idField!
    const rawId = getUploadedFileId(next[field.name]) ?? getUploadedFileId(next[idField])
    const numericId = rawId === null ? null : Number(rawId)
    next[idField] = numericId !== null && Number.isFinite(numericId) ? numericId : null
    delete next[field.name]
  }

  return next
}

 