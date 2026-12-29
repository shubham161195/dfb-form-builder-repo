import { BaseService } from '@/services/baseService'
import type { DynamicUploadedFile } from '@/forms/dynamicFormTypes'

/** Wire shape returned by /image-libraries after envelope unwrap. */
export type ImageLibrary = {
  id: number | string
  image: string
  status?: string
  created_at?: string
  updated_at?: string
}

export type UploadFileResult = {
  url: string
  id: string
}

const IMAGE_LIBRARIES_URL = '/image-libraries'

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/** Accepts a plain ImageLibrary or a lightly wrapped create/get payload. */
export function normalizeImageLibrary(payload: unknown): ImageLibrary {
  if (!isRecord(payload)) {
    throw new Error('Image library response was empty or invalid')
  }

  const record = isRecord(payload.data) ? payload.data : payload
  const id = record.id
  const image = record.image ?? record.url

  if (id === undefined || id === null || String(id).trim() === '') {
    throw new Error('Image library response is missing id')
  }

  if (typeof image !== 'string' || !image.trim()) {
    throw new Error('Image library response is missing image url')
  }

  return {
    id: id as number | string,
    image: image.trim(),
    ...(typeof record.status === 'string' ? { status: record.status } : {}),
    ...(typeof record.created_at === 'string' ? { created_at: record.created_at } : {}),
    ...(typeof record.updated_at === 'string' ? { updated_at: record.updated_at } : {}),
  }
}

/** Maps an ImageLibrary record into the `{ id, url }` shape FileDropzone expects. */
export function toUploadFileResult(record: ImageLibrary): UploadFileResult {
  return {
    id: String(record.id),
    url: record.image || '',
  }
}

/** Builds a success-row DynamicUploadedFile for edit/pre-populate from an ImageLibrary. */
export function toDynamicUploadedFile(record: ImageLibrary, fallbackName = 'image'): DynamicUploadedFile {
  const { id, url } = toUploadFileResult(record)
  const nameFromUrl = url.split('/').pop()?.split('?')[0]
  return {
    id,
    url,
    name: nameFromUrl || fallbackName,
    type: 'image/*',
    status: 'success',
  }
}

class ImageLibrariesApi extends BaseService {
  /**
   * POST multipart/form-data (not encrypted) — field name `image` per Image-libraries API.
   * Response is still encrypted and unwrapped by the apiClient interceptor.
   */
  create(file: File, onProgress: (pct: number) => void, status: 'active' | 'inactive' = 'active') {
    const body = new FormData()
    body.append('image', file)
    body.append('status', status)

    return this.request<unknown>({
      method: 'POST',
      url: IMAGE_LIBRARIES_URL,
      data: body,
      headers: { 'Content-Type': undefined },
      onUploadProgress: (event) => {
        if (!event.total) return
        onProgress(Math.min(100, Math.round((event.loaded / event.total) * 100)))
      },
    })
  }

  getById(id: string | number) {
    return this.get<unknown>(`${IMAGE_LIBRARIES_URL}/${id}`)
  }

  /** GET an absolute API path (e.g. `/image-libraries/1` from form JSON `fetchUrl` + id). */
  getByPath(path: string) {
    return this.get<unknown>(path)
  }

  /** Soft-delete by absolute API path (e.g. `/image-libraries/1` from form JSON `deleteUrl` + id). */
  removeByPath(path: string) {
    return this.delete<unknown>(path)
  }
}

const imageLibrariesApi = new ImageLibrariesApi()

export const imageLibraryService = {
  create: async (file: File, onProgress: (pct: number) => void, status?: 'active' | 'inactive') =>
    normalizeImageLibrary(await imageLibrariesApi.create(file, onProgress, status)),

  getById: async (id: string | number) => normalizeImageLibrary(await imageLibrariesApi.getById(id)),

  getByPath: async (path: string) => normalizeImageLibrary(await imageLibrariesApi.getByPath(path)),

  removeByPath: async (path: string) => {
    await imageLibrariesApi.removeByPath(path)
  },

  remove: async (id: string | number) => {
    await imageLibrariesApi.removeByPath(`${IMAGE_LIBRARIES_URL}/${id}`)
  },

  /** Upload then normalize to FileDropzone's `{ id, url }`. */
  async upload(file: File, onProgress: (pct: number) => void): Promise<UploadFileResult> {
    const record = await imageLibraryService.create(file, onProgress)
    return toUploadFileResult(record)
  },
}

export { IMAGE_LIBRARIES_URL }
