import {
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  useState,
  type FocusEventHandler,
  type MouseEvent,
  type MutableRefObject,
  type Ref,
} from 'react'
import { useDropzone, type Accept, type FileRejection } from 'react-dropzone'
import type { DynamicUploadedFile } from '@/forms/dynamicFormTypes'
import { deleteUploadedFileByUrl, isServerUploadedFileId } from '@/forms/fileFieldIds'
import { resolveUploadedImageSrc } from '@/forms/uploadedFileUrl'
import { uploadFile } from '@/services/fileUploadService'
import styles from './FileDropzone.module.css'

export type { DynamicUploadedFile }

const EMPTY_FILES: DynamicUploadedFile[] = []

type FileDropzoneProps = {
  id?: string
  name?: string
  invalid?: boolean
  disabled?: boolean
  className?: string
  placeholder?: string
  /** Controlled value — successful uploads (and edit-mode pre-populate). */
  value?: DynamicUploadedFile[]
  onChange?: (files: DynamicUploadedFile[]) => void
  onBlur?: FocusEventHandler<HTMLInputElement>
  /** MIME types and/or extensions, e.g. `['image/png', '.jpg']`. */
  accept?: string[]
  maxFiles?: number
  /** Max size in bytes (also enforced by dropzone UI). */
  maxSize?: number
  minSize?: number
  /** Multipart upload endpoint from the form JSON schema. */
  uploadUrl?: string
  /**
   * Soft-delete endpoint from the form JSON schema (`deleteUrl`).
   * On ✕ (and single-file replace), DELETE `{deleteUrl}/{id}` for successful server uploads.
   */
  deleteUrl?: string
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function isImageType(type: string, accept?: string[]) {
  if (type.toLowerCase().startsWith('image/')) return true
  if (!accept?.length) return false

  return accept.every((format) => {
    const normalized = format.trim().toLowerCase()
    return (
      normalized.startsWith('image/') ||
      /^\.(?:avif|bmp|gif|heic|heif|ico|jpe?g|png|svg|tiff?|webp)$/.test(normalized)
    )
  })
}

function createClientFileId() {
  return `file-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

function revokePreviewUrl(url: string | undefined) {
  // Only revoke drop-time previews. Committed `url` values (mock object URLs or real CDN URLs)
  // stay alive for form state, edit, and summary for the session.
  if (url?.startsWith('blob:')) URL.revokeObjectURL(url)
}

/** Form / RHF payload — success only, without local-only File / preview fields. */
function toFormFiles(files: DynamicUploadedFile[]): DynamicUploadedFile[] {
  return files
    .filter((file) => file.status === 'success')
    .map(({ originalFile: _originalFile, previewUrl: _previewUrl, progress: _progress, errorMessage: _errorMessage, ...rest }) => rest)
}

function successSignature(files: DynamicUploadedFile[]): string {
  return JSON.stringify(
    toFormFiles(files).map((file) => ({
      id: file.id,
      name: file.name,
      type: file.type,
      size: file.size,
      url: file.url,
      status: file.status,
    })),
  )
}

function localFilesSignature(files: DynamicUploadedFile[]): string {
  return JSON.stringify(
    files.map((file) => ({
      id: file.id,
      name: file.name,
      status: file.status,
      progress: file.progress,
      url: file.url,
      previewUrl: file.previewUrl,
    })),
  )
}

/** Maps schema `accept` strings into react-dropzone's `{ [mime]: extensions[] }` shape. */
export function toDropzoneAccept(accept?: string[]): Accept | undefined {
  if (!accept?.length) return undefined

  const mapped: Accept = {}

  for (const entry of accept) {
    const trimmed = entry.trim()
    if (!trimmed) continue

    if (trimmed.startsWith('.')) {
      const ext = trimmed.toLowerCase()
      const bucket = mapped['application/octet-stream'] ?? []
      mapped['application/octet-stream'] = bucket.includes(ext) ? bucket : [...bucket, ext]
      continue
    }

    mapped[trimmed] = mapped[trimmed] ?? []
  }

  return mapped
}

function normalizeFiles(value: DynamicUploadedFile[] | undefined): DynamicUploadedFile[] {
  if (!Array.isArray(value)) return EMPTY_FILES
  return value.filter(
    (file) =>
      file &&
      typeof file === 'object' &&
      typeof file.name === 'string' &&
      typeof file.type === 'string' &&
      (file.status === 'uploading' || file.status === 'success' || file.status === 'error'),
  )
}

function mergeRefs<T>(...refs: Array<Ref<T> | undefined>) {
  return (node: T | null) => {
    for (const ref of refs) {
      if (!ref) continue
      if (typeof ref === 'function') ref(node)
      else (ref as MutableRefObject<T | null>).current = node
    }
  }
}

function matchesUploadTarget(entry: DynamicUploadedFile, clientId: string, blob: File) {
  return entry.id === clientId || entry.originalFile === blob || (entry.status === 'uploading' && entry.name === blob.name && entry.size === blob.size)
}

export const FileDropzone = forwardRef<HTMLInputElement, FileDropzoneProps>(
  (
    {
      id,
      name,
      invalid = false,
      disabled = false,
      className,
      placeholder = 'Drag & drop files here, or click to browse',
      value,
      onChange,
      onBlur,
      accept,
      maxFiles,
      maxSize,
      minSize,
      uploadUrl,
      deleteUrl,
    },
    ref,
  ) => {
    const inputRef = useRef<HTMLInputElement>(null)
    const onChangeRef = useRef(onChange)
    const deleteUrlRef = useRef(deleteUrl)
    const lastCommittedRef = useRef(successSignature(normalizeFiles(value)))
    const prevLocalBlobUrlsRef = useRef<Set<string>>(new Set())
    /** clientId → true while an uploadFile() call is in flight for that row. */
    const inFlightUploadsRef = useRef<Map<string, true>>(new Map())
    /** clientIds cancelled via remove/replace — ignore late progress callbacks. */
    const cancelledIdsRef = useRef<Set<string>>(new Set())
    const [files, setFiles] = useState<DynamicUploadedFile[]>(() => normalizeFiles(value))
    const [dropError, setDropError] = useState<string | null>(null)
    const [deletingIds, setDeletingIds] = useState<Set<string>>(() => new Set())

    onChangeRef.current = onChange
    deleteUrlRef.current = deleteUrl

    // Sync successful files from the form (edit / reset) without wiping in-flight uploads.
    useEffect(() => {
      const fromParent = normalizeFiles(value)
      setFiles((prev) => {
        const prevById = new Map(prev.filter((file) => file.id).map((file) => [file.id as string, file]))
        const parentIds = new Set(fromParent.map((file) => file.id).filter(Boolean))
        const mergedParent = fromParent.map((file) => {
          const local = file.id ? prevById.get(file.id) : undefined
          return {
            ...file,
            // Prefer committed upload URL for thumbs; keep local preview only while still uploading.
            previewUrl:
              file.status === 'success'
                ? undefined
                : (local?.previewUrl ?? file.previewUrl),
            originalFile: local?.originalFile ?? file.originalFile,
            progress: local?.progress ?? file.progress,
          }
        })
        const keptLocal = prev.filter((file) => {
          if (file.status === 'uploading' || file.status === 'error') {
            return !file.id || !parentIds.has(file.id)
          }
          // Keep local successes the parent has not echoed yet (prevents wipe + broken blob race).
          if (file.status === 'success' && file.id && !parentIds.has(file.id)) {
            return true
          }
          return false
        })
        const next = [...mergedParent, ...keptLocal]
        if (localFilesSignature(prev) === localFilesSignature(next)) return prev
        return next
      })
    }, [value])

    // Commit only successful uploads to the form — never during render / setState updaters.
    useEffect(() => {
      const signature = successSignature(files)
      if (signature === lastCommittedRef.current) return
      lastCommittedRef.current = signature
      onChangeRef.current?.(toFormFiles(files))
    }, [files])

    // Revoke drop-time preview blob URLs when they leave local state.
    useEffect(() => {
      const previewOnly = new Set<string>()
      for (const file of files) {
        if (file.previewUrl?.startsWith('blob:') && file.previewUrl !== file.url) {
          previewOnly.add(file.previewUrl)
        }
      }

      for (const url of prevLocalBlobUrlsRef.current) {
        if (!previewOnly.has(url)) {
          revokePreviewUrl(url)
        }
      }
      prevLocalBlobUrlsRef.current = previewOnly
    }, [files])

    useEffect(() => {
      return () => {
        for (const url of prevLocalBlobUrlsRef.current) {
          revokePreviewUrl(url)
        }
        prevLocalBlobUrlsRef.current.clear()
        inFlightUploadsRef.current.clear()
        cancelledIdsRef.current.clear()
      }
    }, [])

    const runUpload = useCallback(
      (clientId: string, blob: File) => {
        if (inFlightUploadsRef.current.has(clientId)) return
        cancelledIdsRef.current.delete(clientId)
        inFlightUploadsRef.current.set(clientId, true)

        void uploadFile(blob, uploadUrl || '/api/mock-upload/store-logo', (pct) => {
          if (cancelledIdsRef.current.has(clientId)) return
          // Strict functional update — never close over `files`.
          setFiles((prev) => {
            if (!prev.some((entry) => matchesUploadTarget(entry, clientId, blob))) return prev
            return prev.map((entry) =>
              matchesUploadTarget(entry, clientId, blob)
                ? { ...entry, id: clientId, progress: pct, status: 'uploading' as const }
                : entry,
            )
          })
        })
          .then((result) => {
            inFlightUploadsRef.current.delete(clientId)
            if (cancelledIdsRef.current.has(clientId)) {
              // Uploaded mock URLs stay alive for the session; only drop-time previews are revoked elsewhere.
              return
            }
            setFiles((prev) =>
              prev.map((entry) => {
                if (!matchesUploadTarget(entry, clientId, blob)) return entry
                // Drop-time preview is ephemeral — revoke it and prefer the committed upload URL.
                if (entry.previewUrl && entry.previewUrl !== result.url) {
                  revokePreviewUrl(entry.previewUrl)
                }
                return {
                  ...entry,
                  id: result.id,
                  url: result.url,
                  previewUrl: undefined,
                  status: 'success' as const,
                  progress: 100,
                  errorMessage: undefined,
                }
              }),
            )
          })
          .catch((error: unknown) => {
            inFlightUploadsRef.current.delete(clientId)
            if (cancelledIdsRef.current.has(clientId)) return
            const message = error instanceof Error ? error.message : 'Upload failed'
            setFiles((prev) =>
              prev.map((entry) =>
                matchesUploadTarget(entry, clientId, blob)
                  ? {
                      ...entry,
                      id: clientId,
                      status: 'error' as const,
                      errorMessage: message || 'Upload failed',
                      progress: 0,
                    }
                  : entry,
              ),
            )
          })
      },
      [uploadUrl],
    )

    // Start uploads AFTER uploading rows exist in state (avoids onDrop/setState races that left progress at 0%).
    useEffect(() => {
      for (const file of files) {
        if (file.status !== 'uploading' || !file.originalFile || !file.id) continue
        if (cancelledIdsRef.current.has(file.id)) continue
        if (inFlightUploadsRef.current.has(file.id)) continue
        runUpload(file.id, file.originalFile)
      }
    }, [files, runUpload])

    const onDrop = useCallback((accepted: File[], rejections: FileRejection[]) => {
      setDropError(null)

      if (rejections.length) {
        const first = rejections[0]?.errors[0]
        setDropError(first?.message ?? 'Some files were rejected')
      }

      if (!accepted.length) return

      const limit = maxFiles && maxFiles > 0 ? maxFiles : undefined
      const incoming = accepted.map((blob) => {
        const clientId = createClientFileId()
        return {
          id: clientId,
          name: blob.name,
          type: blob.type || 'application/octet-stream',
          size: blob.size,
          progress: 0,
          status: 'uploading' as const,
          previewUrl: URL.createObjectURL(blob),
          originalFile: blob,
        }
      })

      setFiles((prev) => {
        if (limit === 1) {
          const endpoint = deleteUrlRef.current
          for (const file of prev) {
            if (file.id) {
              cancelledIdsRef.current.add(file.id)
              inFlightUploadsRef.current.delete(file.id)
            }
            // Replacing a single successful upload — soft-delete the previous library record.
            if (endpoint && file.status === 'success' && isServerUploadedFileId(file.id)) {
              void deleteUploadedFileByUrl(endpoint, String(file.id)).catch(() => {
                // Orphan cleanup best-effort; new upload still proceeds.
              })
            }
            revokePreviewUrl(file.previewUrl !== file.url ? file.previewUrl : undefined)
          }
          for (const item of incoming.slice(1)) {
            revokePreviewUrl(item.previewUrl)
          }
          return incoming.slice(0, 1)
        }

        const room = limit ? Math.max(0, limit - prev.length) : incoming.length
        const kept = incoming.slice(0, room)
        for (const item of incoming.slice(room)) {
          revokePreviewUrl(item.previewUrl)
        }
        return [...prev, ...kept]
      })
    }, [maxFiles])

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
      onDrop,
      disabled,
      noClick: true,
      noKeyboard: true,
      accept: toDropzoneAccept(accept),
      maxFiles: maxFiles && maxFiles > 0 ? maxFiles : undefined,
      maxSize,
      minSize,
      multiple: !maxFiles || maxFiles > 1,
    })

    const inputProps = getInputProps({
      id,
      name,
      onBlur,
    })

    async function handleRemove(event: MouseEvent<HTMLButtonElement>, file: DynamicUploadedFile, index: number) {
      event.preventDefault()
      event.stopPropagation()
      if (disabled) return

      const serverId = file.id
      const shouldDeleteRemote =
        Boolean(deleteUrl) && file.status === 'success' && isServerUploadedFileId(serverId)

      if (shouldDeleteRemote && serverId) {
        setDeletingIds((prev) => new Set(prev).add(serverId))
        try {
          await deleteUploadedFileByUrl(deleteUrl!, serverId)
        } catch (error: unknown) {
          const message = error instanceof Error ? error.message : 'Failed to delete image'
          setDropError(message || 'Failed to delete image')
          setDeletingIds((prev) => {
            const next = new Set(prev)
            next.delete(serverId)
            return next
          })
          return
        }
        setDeletingIds((prev) => {
          const next = new Set(prev)
          next.delete(serverId)
          return next
        })
      }

      if (file.id) {
        cancelledIdsRef.current.add(file.id)
        inFlightUploadsRef.current.delete(file.id)
      }

      if (file.previewUrl && file.previewUrl !== file.url) {
        revokePreviewUrl(file.previewUrl)
      }
      // Do not revoke committed upload URLs — submissions/edit/summary still reference them this session.

      setFiles((prev) => prev.filter((entry, i) => (file.id ? entry.id !== file.id : i !== index)))
      setDropError(null)
      if (inputRef.current) {
        inputRef.current.value = ''
      }
    }

    function handleRetry(event: MouseEvent<HTMLButtonElement>, file: DynamicUploadedFile) {
      event.preventDefault()
      event.stopPropagation()
      if (disabled) return

      const blob = file.originalFile
      if (!blob) {
        setFiles((prev) =>
          prev.map((entry) =>
            entry.id === file.id
              ? {
                  ...entry,
                  status: 'error' as const,
                  errorMessage: 'Original file is no longer available. Please re-add it.',
                }
              : entry,
          ),
        )
        return
      }

      const clientId = file.id || createClientFileId()
      cancelledIdsRef.current.delete(clientId)
      inFlightUploadsRef.current.delete(clientId)

      setFiles((prev) =>
        prev.map((entry) =>
          entry.id === file.id || entry.originalFile === blob
            ? { ...entry, id: clientId, status: 'uploading' as const, progress: 0, errorMessage: undefined }
            : entry,
        ),
      )
      // useEffect will pick up status:uploading and call runUpload.
    }

    const atCapacity = Boolean(maxFiles && files.length >= maxFiles)
    const promptText =
      atCapacity && maxFiles === 1
        ? 'Click to replace file, or drag a new one here'
        : atCapacity
          ? 'Maximum files reached — remove one to add another'
          : placeholder

    const browseDisabled = disabled || (atCapacity && maxFiles !== 1)

    return (
      <div className={[styles.root, className].filter(Boolean).join(' ')}>
        <div
          {...getRootProps({
            className: [
              styles.dropzone,
              isDragActive ? styles.dragging : '',
              invalid ? styles.invalid : '',
              browseDisabled ? styles.disabled : '',
            ]
              .filter(Boolean)
              .join(' '),
            role: 'button',
            tabIndex: browseDisabled ? -1 : 0,
            onClick: (event) => {
              event.preventDefault()
              event.stopPropagation()
              if (!browseDisabled) {
                inputRef.current?.click()
              }
            },
            onKeyDown: (event) => {
              if (browseDisabled) return
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                inputRef.current?.click()
              }
            },
          })}
        >
          <input
            {...inputProps}
            ref={mergeRefs(inputRef, ref)}
            disabled={browseDisabled}
            aria-invalid={invalid || undefined}
            onClick={(event) => {
              event.stopPropagation()
            }}
          />
          <div className={styles.prompt} style={{ pointerEvents: 'none' }}>
            <span className={styles.promptStrong} style={{ pointerEvents: 'none' }}>
              {promptText}
            </span>
            {accept?.length ? (
              <span className={styles.hint} style={{ pointerEvents: 'none' }}>
                Accepted: {accept.join(', ')}
              </span>
            ) : null}
            {maxSize ? (
              <span className={styles.hint} style={{ pointerEvents: 'none' }}>
                Max size: {formatBytes(maxSize)}
              </span>
            ) : null}
            {maxFiles !== undefined && maxFiles > 0 ? (
              <span className={styles.hint} style={{ pointerEvents: 'none' }}>
                Max files allowed: {maxFiles}
              </span>
            ) : null}
          </div>
        </div>

        {dropError ? (
          <p className={styles.dropError} role="alert">
            {dropError}
          </p>
        ) : null}

        {files.length > 0 ? (
          <ul className={styles.fileList}>
            {files.map((file, index) => {
              // Local preview while uploading; resolved mock/CDN URL once success (never raw blob: after reload).
              const thumbSrc =
                file.status === 'success'
                  ? resolveUploadedImageSrc(file.url) || file.previewUrl
                  : file.previewUrl || resolveUploadedImageSrc(file.url)
              return (
                <li key={file.id ?? `${file.name}-${index}`} className={styles.preview} title={file.name}>
                  {isImageType(file.type, accept) && thumbSrc ? (
                    <img
                      src={thumbSrc}
                      alt=""
                      className={styles.thumbnail}
                      style={{ pointerEvents: 'none' }}
                      onError={(event) => {
                        event.currentTarget.style.display = 'none'
                        const fallback = event.currentTarget.nextElementSibling
                        if (fallback instanceof HTMLElement) fallback.hidden = false
                      }}
                    />
                  ) : null}
                  <span className={styles.fileIcon} hidden={Boolean(isImageType(file.type, accept) && thumbSrc)} aria-hidden="true" style={{ pointerEvents: 'none' }}>
                    FILE
                  </span>

                  {file.status === 'uploading' || file.status === 'error' ? (
                  <div className={styles.fileMeta}>
                    {file.status === 'uploading' ? (
                      <div className={styles.uploadProgress}>
                        <progress value={file.progress ?? 0} max={100} className={styles.progressBar} />
                        <span className={styles.progressLabel}>{Math.round(file.progress ?? 0)}%</span>
                      </div>
                    ) : null}

                    {file.status === 'error' ? (
                      <div className={styles.uploadError}>
                        <span role="alert">{file.errorMessage || 'Upload failed'}</span>
                        <button type="button" className={styles.retry} disabled={disabled} onClick={(event) => handleRetry(event, file)}>
                          Retry
                        </button>
                      </div>
                    ) : null}
                  </div>
                  ) : null}

                  <button
                    type="button"
                    className={styles.clear}
                    aria-label={`Remove ${file.name}`}
                    disabled={
                      disabled ||
                      file.status === 'uploading' ||
                      Boolean(file.id && deletingIds.has(file.id))
                    }
                    onClick={(event) => void handleRemove(event, file, index)}
                  >
                    ×
                  </button>
                </li>
              )
            })}
          </ul>
        ) : null}
      </div>
    )
  },
)

FileDropzone.displayName = 'FileDropzone'
