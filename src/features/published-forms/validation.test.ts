import { describe, expect, it } from 'vitest'
import { validatePublishedForm } from './validation'
import type { PublishedFormField } from './types'

const field = (type: string, validations: NonNullable<PublishedFormField['validations']>, overrides: Partial<PublishedFormField> = {}): PublishedFormField => ({ fieldId: 'value', label: 'Value', type, validations, ...overrides })

describe('published form client validation', () => {
  it('validates required fields and configured messages', () => {
    expect(validatePublishedForm([field('text', [{ code: 'required', message: 'Enter a value' }])], { value: '' })).toEqual([{ fieldId: 'value', message: 'Enter a value' }])
  })

  it('validates length, numeric bounds, email, url, and pattern rules', () => {
    const fields = [
      field('text', [{ code: 'minlength', value: 3 }]),
      field('text', [{ code: 'maxlength', value: 3 }], { fieldId: 'long', label: 'Long' }),
      field('number', [{ code: 'min', value: 2 }, { code: 'max', value: 8 }], { fieldId: 'amount', label: 'Amount' }),
      field('email', ['email'], { fieldId: 'email', label: 'Email' }),
      field('url', ['url'], { fieldId: 'url', label: 'URL' }),
      field('text', [{ code: 'pattern', pattern: '^ABC$' }], { fieldId: 'code', label: 'Code' }),
    ]
    const issues = validatePublishedForm(fields, { value: 'x', long: 'longer', amount: 9, email: 'nope', url: 'not a url', code: 'abc' })
    expect(issues.map((issue) => issue.fieldId)).toEqual(['value', 'long', 'amount', 'email', 'url', 'code'])
  })

  it('treats whitespace as empty for required fields', () => {
    expect(validatePublishedForm([field('text', [{ code: 'required', message: 'Enter a value' }])], { value: '   ' })).toEqual([
      { fieldId: 'value', message: 'Enter a value' },
    ])
  })

  it('rejects an unchecked required checkbox', () => {
    expect(validatePublishedForm([field('checkbox', [{ code: 'required' }], { label: 'Agree' })], { value: false })).toEqual([
      { fieldId: 'value', message: 'Agree is required.' },
    ])
  })

  it('validates integer, phone, and mobile rules', () => {
    const fields = [
      field('number', [{ code: 'integer' }], { fieldId: 'qty', label: 'Quantity' }),
      field('tel', [{ code: 'phone' }], { fieldId: 'phone', label: 'Phone' }),
      field('tel', [{ code: 'mobile', message: 'Use an Indian mobile number' }], { fieldId: 'mobile', label: 'Mobile' }),
    ]
    const issues = validatePublishedForm(fields, { qty: 1.5, phone: '12345', mobile: '1234567890' })
    expect(issues).toEqual([
      { fieldId: 'qty', message: 'Quantity must be a whole number.' },
      { fieldId: 'phone', message: 'Enter a 10-digit phone number for Phone.' },
      { fieldId: 'mobile', message: 'Use an Indian mobile number' },
    ])
    expect(validatePublishedForm(fields, { qty: 2, phone: '9876543210', mobile: '9876543210' })).toEqual([])
  })
})