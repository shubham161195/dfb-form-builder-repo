import { describe, expect, it } from 'vitest'
import { decryptCustomPayload, decryptCustomTokenValue, encryptCustomPayload, encryptCustomToken } from './customEncryptCore'

const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'

describe('customEncryptCore payload lengths', () => {
  it('keeps the legacy token header for short payloads', () => {
    const token = encryptCustomToken(chars, 'hello')

    expect(decryptCustomTokenValue(chars, token)).toBe('hello')
  })

  it('round-trips payloads longer than the legacy four-digit length limit', () => {
    const payload = { fields: Array.from({ length: 25 }, (_, index) => ({ fieldId: `field_${index}`, value: 'x'.repeat(500) })) }
    const encrypted = encryptCustomPayload(chars, payload)

    expect(decryptCustomPayload(chars, encrypted)).toEqual(payload)
  })
})
