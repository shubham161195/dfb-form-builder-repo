import { BaseService } from '@/services/baseService'
import { uploadFile as mockUploadFile } from '@/mocks/dynamicFormsApi'
import {
  IMAGE_LIBRARIES_URL,
  imageLibraryService,
  type UploadFileResult,
} from '@/services/imageLibraryService'

/**
 * Demo/POC upload endpoints with no real backend yet — everything else (any production
 * module's own upload path from the form JSON `uploadUrl`) goes through the real API below.
 * Same allowlist-of-fakes pattern as `formService.ts`'s MOCK_ONLY_FORM_IDS and
 * `dynamicFieldOptionsService.ts`'s MOCK_ONLY_URLS.
 *
 * To go live for a field: put the real path on the schema's `uploadUrl`, and remove that
 * path from this set (or never add it). No FileDropzone changes required.
 *
 * `/image-libraries` is handled by `imageLibraryService` (multipart field `image`, not `file`).
 */
const MOCK_ONLY_UPLOAD_URLS = new Set([
  '/api/mock-upload',
  '/api/mock-upload/store-logo',
])

class FileUploadApi extends BaseService {
  // POST multipart/form-data to the field's schema `uploadUrl`.
  // Envelope `data` shape: `{ url: string, id: string }` (CDN/public URL + storage id).
  upload(uploadUrl: string, file: File, onProgress: (pct: number) => void) {
    const body = new FormData()
    body.append('file', file)

    return this.request<UploadFileResult>({
      method: 'POST',
      url: uploadUrl,
      data: body,
      // Let the browser set the multipart boundary (instance default is application/json).
      headers: { 'Content-Type': undefined },
      onUploadProgress: (event) => {
        if (!event.total) return
        onProgress(Math.min(100, Math.round((event.loaded / event.total) * 100)))
      },
    })
  }
}

const fileUploadApi = new FileUploadApi()

/**
 * Uploads a file to the schema-provided `uploadUrl`.
 * Allowlisted demo URLs hit `dynamicFormsApi`; `/image-libraries` uses Image-libraries create;
 * everything else hits the real backend through the same BaseService plumbing
 * (encryption skip for FormData, envelope unwrap, errors).
 */
export async function uploadFile(
  file: File,
  uploadUrl: string,
  onProgress: (pct: number) => void,
): Promise<UploadFileResult> {
  if (MOCK_ONLY_UPLOAD_URLS.has(uploadUrl)) {
    return mockUploadFile(file, uploadUrl, onProgress)
  }

  if (uploadUrl === IMAGE_LIBRARIES_URL) {
    return imageLibraryService.upload(file, onProgress)
  }

  return fileUploadApi.upload(uploadUrl, file, onProgress)
}
