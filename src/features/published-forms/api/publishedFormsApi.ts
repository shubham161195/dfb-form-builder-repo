import { env } from '@/config/env'
import type { PublishedForm, PublishedFormSubmission } from '../types'

type ApiEnvelope<T> = {
  success: boolean
  message?: string
  data: T
  errors?: unknown
}

export class PublishedFormApiError extends Error {
  fieldErrors: Record<string, string>

  constructor(message: string, fieldErrors: Record<string, string> = {}) {
    super(message)
    this.name = 'PublishedFormApiError'
    this.fieldErrors = fieldErrors
  }
}

function getApiBasePath() {
  const configured = env.VITE_PUBLISHED_FORM_API_BASE_PATH || '/api/v1'
  const url = new URL(configured, window.location.origin)
  if (url.origin !== window.location.origin) {
    throw new PublishedFormApiError('The published form API must use the same-origin proxy path.')
  }
  return url.pathname.replace(/\/$/, '')
}

function extractFieldErrors(payload: unknown): Record<string, string> {
  if (!payload || typeof payload !== 'object') return {}
  const body = payload as Record<string, unknown>
  const nestedData = body.data && typeof body.data === 'object' ? body.data as Record<string, unknown> : undefined
  const source = body.errors ?? body.fieldErrors ?? nestedData?.errors ?? nestedData?.fieldErrors
  if (!source || typeof source !== 'object') return {}

  const entries: Array<[string, unknown]> = Array.isArray(source)
    ? source.flatMap((item) => item && typeof item === 'object' && typeof (item as { fieldId?: unknown }).fieldId === 'string'
      ? [[(item as { fieldId: string }).fieldId, (item as { message?: unknown }).message] as [string, unknown]]
      : [])
    : Object.entries(source as Record<string, unknown>)

  return Object.fromEntries(entries.flatMap(([fieldId, error]) => {
    const message = typeof error === 'string'
      ? error
      : Array.isArray(error)
        ? error.find((item) => typeof item === 'string')
        : error && typeof error === 'object' && typeof (error as { message?: unknown }).message === 'string'
          ? (error as { message: string }).message
          : undefined
    return typeof message === 'string' ? [[fieldId, message]] : []
  }))
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${getApiBasePath()}${path}`, {
      ...init,
      credentials: 'same-origin',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json', ...init?.headers },
    })
  } catch {
    throw new PublishedFormApiError('Unable to reach the form service. Check your connection and try again.')
  }

  const payload: unknown = await response.json().catch(() => null)
  const envelope = payload as ApiEnvelope<T> | null
  if (!response.ok || !envelope || envelope.success !== true) {
    const message = envelope?.message || `The form service returned an error (${response.status}).`
    throw new PublishedFormApiError(message, extractFieldErrors(payload))
  }
  return envelope.data
}

export function getPublishedForm(formId: string, version?: number, signal?: AbortSignal) {
  const query = version === undefined ? '' : `?version=${encodeURIComponent(String(version))}`
  return request<PublishedForm>(`/forms/${encodeURIComponent(formId)}${query}`, { method: 'GET', signal })
}

export function submitPublishedForm(formId: string, submission: PublishedFormSubmission) {
  return request<unknown>(`/forms/${encodeURIComponent(formId)}/submissions`, {
    method: 'POST',
    body: JSON.stringify(submission),
  })
}