import axios from 'axios'
import type { ApiEnvelope } from '@/services/baseService'

function validationDetail(errors: unknown) {
  if (!errors || typeof errors !== 'object') return ''
  const values = Array.isArray(errors) ? errors : Object.values(errors as Record<string, unknown>)
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value.trim()
    if (Array.isArray(value)) {
      const message = value.find((item) => typeof item === 'string' && item.trim())
      if (typeof message === 'string') return message.trim()
    }
  }
  return ''
}

class ErrorHandler {
  handle(error: unknown) {
    if (axios.isAxiosError(error)) {
      const envelope = error.response?.data as (Partial<ApiEnvelope<unknown>> & { errors?: unknown }) | undefined
      const detail = validationDetail(envelope?.errors)
      if (envelope?.message && detail && !envelope.message.includes(detail)) {
        return new Error(`${envelope.message} ${detail}`)
      }
      if (envelope?.message) {
        return new Error(envelope.message)
      }
      if (detail) return new Error(detail)
      return new Error(error.message)
    }

    if (error instanceof Error) {
      return error
    }

    return new Error('Unexpected error occurred')
  }
}

export const errorHandler = new ErrorHandler()
