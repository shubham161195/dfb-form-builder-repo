import type { ReactNode } from 'react'
import type { DynamicUploadedFile } from '@/forms/dynamicFormTypes'
import { resolveUploadedImageSrc } from '@/forms/uploadedFileUrl'
import styles from './FormSummary.module.css'

function isUploadedFile(value: unknown): value is DynamicUploadedFile {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as DynamicUploadedFile).name === 'string' &&
    typeof (value as DynamicUploadedFile).type === 'string' &&
    typeof (value as DynamicUploadedFile).status === 'string'
  )
}

/** Saved multi-image and multi-file rows are `{ id, url, name, type }` and have no upload status. */
function toSummaryFile(value: unknown): DynamicUploadedFile | null {
  if (isUploadedFile(value)) return value
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const record = value as Record<string, unknown>
  const url = typeof record.url === 'string'
    ? record.url.trim()
    : typeof record.image === 'string'
      ? record.image.trim()
      : ''
  const nameFromUrl = url ? url.split(/[/?#]/).filter(Boolean).pop() : undefined
  const name = typeof record.name === 'string' && record.name.trim() ? record.name.trim() : nameFromUrl
  const type = typeof record.type === 'string' ? record.type.trim() : ''
  if (!name || !url) return null
  const status = record.status === 'uploading' || record.status === 'success' || record.status === 'error'
    ? record.status
    : 'success'
  return {
    ...(record.id === undefined || record.id === null || record.id === '' ? {} : { id: String(record.id) }),
    name,
    type: type || 'application/octet-stream',
    ...(typeof record.size === 'number' ? { size: record.size } : {}),
    url,
    status,
  }
}

function renderUploadedFile(file: DynamicUploadedFile, key: string | number): ReactNode {
  const imageSrc = resolveUploadedImageSrc(file.url)
  const isImage = file.type.startsWith('image/') && Boolean(imageSrc)

  return (
    <span key={key} className={styles.fileItem} title={file.name}>
      {isImage ? (
        <img
          src={imageSrc}
          alt=""
          width={36}
          height={36}
          title={file.name}
          className={styles.thumbnail}
          onError={(event) => {
            event.currentTarget.style.display = 'none'
            const fallback = event.currentTarget.nextElementSibling
            if (fallback instanceof HTMLElement) fallback.hidden = false
          }}
        />
      ) : null}
      <span className={styles.fileBadge} hidden={isImage} title={file.name} aria-hidden="true">FILE</span>
    </span>
  )
}

/**
 * Renders a dynamic form field value for read-only / summary views.
 * File payloads show a thumbnail or file icon. The file name is the hover title.
 */
export function renderSummaryValue(value: unknown): ReactNode {
  if (typeof value === 'boolean') {
    return value ? 'Yes' : 'No'
  }

  if (typeof value === 'string' || typeof value === 'number') {
    return value
  }

  if (value == null) {
    return '—'
  }

  const storedFile = toSummaryFile(value)
  if (storedFile) {
    return renderUploadedFile(storedFile, storedFile.name)
  }

  if (Array.isArray(value)) {
    if (value.length === 0) {
      return '—'
    }

    const storedFiles = value.map(toSummaryFile)
    if (storedFiles.every((file) => file)) {
      return (
        <span className={styles.fileList}>
          {storedFiles.map((file, index) => renderUploadedFile(file!, `${file!.name}-${index}`))}
        </span>
      )
    }

    if (value.every((item) => typeof item === 'string')) {
      return (
        <span className={styles.chips}>
          {value.map((tag) => (
            <span key={tag} className={styles.chip}>
              {tag}
            </span>
          ))}
        </span>
      )
    }

    if (value.every((item) => typeof item === 'object' && item !== null && !Array.isArray(item))) {
      return value
        .map((item, index) => {
          const entries = Object.entries(item as Record<string, unknown>).filter(
            ([key]) => key !== 'base64' && key !== 'url',
          )
          return `${index + 1}. ${entries.map(([key, entry]) => `${key}: ${String(entry)}`).join(', ')}`
        })
        .join(' | ')
    }

    return value.map((item) => String(item)).join(', ')
  }

  if (typeof value === 'object') {
    const record = value as Record<string, unknown>
    if ('status' in record || 'url' in record) {
      const name = typeof record.name === 'string' ? record.name : 'File'
      const type = typeof record.type === 'string' ? record.type : ''
      const size = typeof record.size === 'number' ? record.size : undefined
      const url = typeof record.url === 'string' ? record.url : undefined
      const status =
        record.status === 'uploading' || record.status === 'success' || record.status === 'error'
          ? record.status
          : 'success'
      return renderUploadedFile({ name, type, size, url, status }, name)
    }
  }

  return String(value)
}

type FormSummaryProps = {
  record: Record<string, unknown>
  hiddenKeys?: string[]
}

function formatFieldLabel(key: string): string {
  const withSpaces = key.replace(/([A-Z])/g, ' $1').trim()
  return withSpaces.charAt(0).toUpperCase() + withSpaces.slice(1).toLowerCase()
}

/** Read-only key/value summary of a dynamic form submission or entity record. */
export function FormSummary({ record, hiddenKeys = ['id'] }: FormSummaryProps) {
  const hidden = new Set(hiddenKeys)
  const entries = Object.entries(record).filter(([key]) => !hidden.has(key))

  return (
    <div className={styles.summary}>
      {entries.map(([key, value]) => (
        <p key={key} className={styles.row}>
          <span className={styles.label}>{formatFieldLabel(key)}:</span>
          <span className={styles.value}>{renderSummaryValue(value)}</span>
        </p>
      ))}
    </div>
  )
}
