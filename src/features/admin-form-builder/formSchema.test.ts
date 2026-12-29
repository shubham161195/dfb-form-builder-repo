import { describe, expect, it } from 'vitest'
import { buildFormJson, generateFormJsonId } from './formSchema'
import type { FormDefinition, ValidationDefinition } from './types'

const form: FormDefinition = {
  id: 'form-1', formId: 'contact', formName: 'Contact', description: '', version: 1, status: 'published', fields: [
    { id: 'field-1', fieldId: 'email', label: 'Email', className: '', placeholder: '', defaultValue: '', type: 'text', options: [], validations: [{ type: 'required', value: true }] },
  ], createdAt: '', updatedAt: '',
}
const defaults: ValidationDefinition[] = [{ id: 'required', name: 'Required', code: 'required', dataType: 'boolean', parameterSchema: '', defaultMessage: 'Global required message', applicableInputTypes: [], status: 'active', createdAt: '', updatedAt: '' }]

describe('form schema serialization', () => {
  it('generates a lowercase kebab-case form id from the form name', () => {
    expect(generateFormJsonId('Employee Information')).toBe('employee-information-form')
    expect(generateFormJsonId('ProductInformation')).toBe('product-information-form')
  })

  it('persists SEO configuration in generated form JSON', () => {
    const withSeo = { ...form, seo: { enabled: true, title: 'Contact', description: 'Contact us', keywords: 'email' } }
    expect(buildFormJson(withSeo, defaults).seo).toEqual(withSeo.seo)
  })

  it('serializes configured global validation defaults', () => {
    expect(buildFormJson(form, defaults).fields[0].validations[0].message).toBe('Global required message')
    expect(buildFormJson(form, defaults).fields[0].validations[0].customMessage).toBe('Global required message')
  })

  it('serializes the canonical id derived from the form name', () => {
    expect(buildFormJson({ ...form, formId: '' }, defaults).formId).toBe('contact-form')
  })

  it('preserves an existing form ID when serializing an edited form', () => {
    expect(buildFormJson({ ...form, formId: 'stable-contact-id', formName: 'Updated Contact' }, defaults).formId).toBe('stable-contact-id')
  })

  it('serializes a field-specific validation message over the global default', () => {
    const overridden = { ...form, fields: [{ ...form.fields[0], validations: [{ type: 'required', value: true, message: 'Enter an email' }] }] }
    expect(buildFormJson(overridden, defaults).fields[0].validations[0].message).toBe('Enter an email')
    expect(buildFormJson(overridden, defaults).fields[0].validations[0].customMessage).toBe('Enter an email')
  })

  it('serializes custom CSS and field event scripts for any renderer', () => {
    const styled = {
      ...form,
      customCss: 'input { color: navy; }',
      fields: [{ ...form.fields[0], events: [{ code: 'onchange', script: 'field.dataset.ready = "yes"' }] }],
    }
    const json = buildFormJson(styled, defaults)
    expect(json.customCss).toBe('input { color: navy; }')
    expect(json.presentation.scopeClass).toBe('df-form-contact')
    expect(json.presentation.scopedCss).toContain('.df-form-contact input')
    expect(json.presentation.adapters).toEqual(expect.arrayContaining(['react', 'angular', 'php', 'django', 'spring']))
    expect(json.fields[0].events).toEqual([{ code: 'onchange', script: 'field.dataset.ready = "yes"' }])
  })

  it('serializes a form-specific validation parameter value', () => {
    const configured = { ...form, fields: [{ ...form.fields[0], validations: [{ type: 'minlength', value: 4 }] }] }
    expect(buildFormJson(configured, defaults).fields[0].validations[0]).toEqual({
      type: 'minlength',
      value: 4,
      customMessage: '',
      message: '',
    })
  })
})
