/**
 * Resolves a stored upload `url` into something safe to put on `<img src>`.
 *
 * - Real API: `https://…` CDN URLs pass through.
 * - Mock API: short `/mock-uploads/<id>` keys resolve from sessionStorage (survives reload in-tab).
 * - Stale `blob:` / legacy `example.com` URLs return undefined so we never hit the network
 *   (avoids `ERR_FILE_NOT_FOUND` / `ERR_NAME_NOT_RESOLVED` console noise after reload).
 */
const MOCK_UPLOAD_PATH_PREFIX = '/mock-uploads/'
const MOCK_UPLOAD_STORAGE_PREFIX = 'becafe:mock-upload:'

export function mockUploadPublicUrl(id: string): string {
  return `${MOCK_UPLOAD_PATH_PREFIX}${id}`
}

export function persistMockUpload(id: string, dataUrl: string): void {
  if (typeof sessionStorage === 'undefined') return
  try {
    sessionStorage.setItem(`${MOCK_UPLOAD_STORAGE_PREFIX}${id}`, dataUrl)
  } catch {
    // Quota exceeded — thumbnails simply won't survive reload; upload still succeeds.
  }
}

export function resolveUploadedImageSrc(url: string | undefined): string | undefined {
  if (!url) return undefined

  // Legacy / dead demo strings — do not fetch.
  if (url.includes('example.com') || url.includes('://fake')) return undefined

  // Object URLs die on full page reload; never put them on <img> after persist.
  if (url.startsWith('blob:')) return undefined

  if (url.startsWith('data:')) return url

  if (url.startsWith('http://') || url.startsWith('https://')) return url

  if (url.startsWith(MOCK_UPLOAD_PATH_PREFIX)) {
    if (typeof sessionStorage === 'undefined') return undefined
    const id = url.slice(MOCK_UPLOAD_PATH_PREFIX.length)
    return sessionStorage.getItem(`${MOCK_UPLOAD_STORAGE_PREFIX}${id}`) ?? undefined
  }

  // Image-libraries (and similar) often return a site-relative path — usable as <img src> as-is.
  if (url.startsWith('/')) return url

  // Some storage providers return relative upload paths without a leading slash.
  if (url.includes('/')) return `/${url}`

  return undefined
}
