/**
 * Pure custom encrypt/decrypt helpers (no server env dependencies).
 */

import { parseEncryptedQueryPayload, serializeEncryptedQueryPayload } from './encryptedQueryPayload'

export const CUSTOM_REQUEST_DATA_FIELD = 'request_data'
export const CUSTOM_RESPONSE_DATA_FIELD = 'response_data'

const TOKEN_DAY_LENGTH = 2
const LEGACY_PAYLOAD_LENGTH_WIDTH = 4
const EXTENDED_LENGTH_MARKER = '~'
const EXTENDED_PAYLOAD_LENGTH_WIDTH = 8
const MAX_EXTENDED_PAYLOAD_LENGTH = 10 ** EXTENDED_PAYLOAD_LENGTH_WIDTH - 1

function numToChar(chars: string, num: number): string {
  return chars[num % 62]
}

function charToNum(chars: string, char: string): number {
  return chars.indexOf(char)
}

export function encodeString(chars: string, str: string): string {
  let result = ''
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i)
    const high = Math.floor(code / 62)
    const low = code % 62
    result += numToChar(chars, high) + numToChar(chars, low)
  }

  return result
}

export function decodeString(chars: string, token: string): string {
  if (!token || token.length % 2 !== 0) {
    throw new Error('Invalid token')
  }

  let result = ''

  for (let i = 0; i < token.length; i += 2) {
    const high = charToNum(chars, token[i])
    const low = charToNum(chars, token[i + 1])

    if (high < 0 || low < 0) {
      throw new Error('Invalid token')
    }

    const code = high * 62 + low
    result += String.fromCharCode(code)
  }
  return result
}

export function encryptCustomToken(chars: string, inputString: string, slug: string = 'bs255T'): string {
  const dd = String(new Date().getDate()).padStart(TOKEN_DAY_LENGTH, '0')
  let base: string
  if (inputString.length < 10 ** LEGACY_PAYLOAD_LENGTH_WIDTH) {
    const inputLength = inputString.length.toString().padStart(LEGACY_PAYLOAD_LENGTH_WIDTH, '0')
    base = `${dd}${inputLength}${inputString}${slug}`
  } else {
    if (inputString.length > MAX_EXTENDED_PAYLOAD_LENGTH) {
      throw new Error(`Payload exceeds the maximum supported length of ${MAX_EXTENDED_PAYLOAD_LENGTH}`)
    }
    const inputLength = inputString.length.toString().padStart(EXTENDED_PAYLOAD_LENGTH_WIDTH, '0')
    base = `${dd}${EXTENDED_LENGTH_MARKER}${inputLength}${inputString}${slug}`
  }
  return encodeString(chars, base)
}

export function decryptCustomTokenValue(chars: string, token: string): string {
  if (!token || !token.trim()) {
    throw new Error('Invalid token')
  }

  const decoded = decodeString(chars, token.trim())
  const usesExtendedLength = decoded[TOKEN_DAY_LENGTH] === EXTENDED_LENGTH_MARKER
  const lengthStart = TOKEN_DAY_LENGTH + (usesExtendedLength ? 1 : 0)
  const lengthWidth = usesExtendedLength ? EXTENDED_PAYLOAD_LENGTH_WIDTH : LEGACY_PAYLOAD_LENGTH_WIDTH
  const headerLength = lengthStart + lengthWidth

  if (decoded.length < headerLength) {
    throw new Error('Invalid token')
  }

  const lengthValue = decoded.slice(lengthStart, headerLength)
  if (!/^\d+$/.test(lengthValue)) {
    throw new Error('Invalid token')
  }
  const inputLength = Number(lengthValue)

  if (!Number.isFinite(inputLength) || inputLength < 0) {
    throw new Error('Invalid token')
  }

  const payload = decoded.slice(headerLength, headerLength + inputLength)

  if (payload.length !== inputLength) {
    throw new Error('Invalid token')
  }

  return payload
}

export function encryptCustomPayload(chars: string, data: unknown, slug?: string): string {
  const serialized = typeof data === 'string' ? data : JSON.stringify(data)
  return encryptCustomToken(chars, serialized, slug)
}

export function decryptCustomPayload(chars: string, token: string): unknown {
  const decrypted = decryptCustomTokenValue(chars, token)

  try {
    return JSON.parse(decrypted) as unknown
  } catch {
    return decrypted
  }
}

export function buildEncryptedRequestBody(chars: string, payload: unknown): Record<string, string> {
  return {
    [CUSTOM_REQUEST_DATA_FIELD]: encryptCustomPayload(chars, payload),
  }
}

export function buildEncryptedQueryString(chars: string, payload: unknown): string {
  const serialized = serializeEncryptedQueryPayload(payload)
  const encrypted = encryptCustomPayload(chars, serialized)
  return `?${CUSTOM_REQUEST_DATA_FIELD}=${encodeURIComponent(encrypted)}`
}

export function appendEncryptedQueryToUrl(chars: string, url: string, payload: unknown): string {
  const serialized = serializeEncryptedQueryPayload(payload)
  const encrypted = encryptCustomPayload(chars, serialized)
  const separator = url.includes('?') ? '&' : '?'
  return `${url}${separator}${CUSTOM_REQUEST_DATA_FIELD}=${encodeURIComponent(encrypted)}`
}

export function decryptQueryPayload(chars: string, searchParams: URLSearchParams): unknown | null {
  const encrypted = searchParams.get(CUSTOM_REQUEST_DATA_FIELD)
  if (!encrypted?.trim()) {
    return null
  }

  const decrypted = decryptCustomPayload(chars, encrypted.trim())
  const parsed = parseEncryptedQueryPayload(decrypted)
  if (parsed !== null) {
    return parsed
  }

  return decrypted
}

export function isEncryptedQueryParams(searchParams: URLSearchParams): boolean {
  const encrypted = searchParams.get(CUSTOM_REQUEST_DATA_FIELD)
  return typeof encrypted === 'string' && encrypted.trim().length > 0
}
