import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from '@/services/apiClient'
import { adminFormBuilderApi } from './adminFormBuilderApi'
import type { FormDefinition } from '../types'

afterEach(() => vi.restoreAllMocks())

const publishedForm: FormDefinition = {
  id: 'form-1',
  formId: 'employee-information-form',
  formName: 'Employee Information',
  description: '',
  seo: { enabled: true, title: 'Employees', description: 'Employee directory', keywords: 'staff' },
  version: 2,
  status: 'published',
  fields: [],
  createdAt: '',
  updatedAt: '',
}

function backendForm(id: string, status: 'draft' | 'published' | 'inactive') {
  return {
    id,
    formId: publishedForm.formId,
    name: publishedForm.formName,
    description: publishedForm.description,
    seo: publishedForm.seo,
    version: 3,
    status,
    fields: [],
    createdAt: '',
    updatedAt: '',
  }
}

function mockFormResponses(responses: unknown[]) {
  const requests: Array<{ method?: string; url?: string; data?: unknown }> = []
  vi.spyOn(api, 'request').mockImplementation(async (config) => {
    requests.push({ method: config.method, url: config.url, data: config.data })
    return { data: { success: true, message: 'ok', data: responses.shift() } } as never
  })
  return requests
}

describe('published form versioning', () => {
  it('publishes an existing draft directly without trying to create another draft', async () => {
    const draft = { ...publishedForm, id: 'form-draft', status: 'draft' as const, version: 0 }
    const requests = mockFormResponses([
      backendForm('form-draft', 'draft'),
      backendForm('form-draft', 'published'),
    ])

    const saved = await adminFormBuilderApi.updateForm(draft, {}, true)

    expect(requests.map(({ method, url }) => [method, url])).toEqual([
      ['PUT', '/forms/form-draft'],
      ['POST', '/forms/form-draft/publish'],
    ])
    expect(saved.status).toBe('published')
  })

  it('saves an existing draft without publishing it', async () => {
    const draft = { ...publishedForm, id: 'form-draft', status: 'draft' as const, version: 0 }
    const requests = mockFormResponses([backendForm('form-draft', 'draft')])

    const saved = await adminFormBuilderApi.updateForm(draft)

    expect(requests.map(({ method, url }) => [method, url])).toEqual([
      ['PUT', '/forms/form-draft'],
    ])
    expect(saved.status).toBe('draft')
  })

  it('preserves module and cascading settings and normalizes numeric validation parameters', async () => {
    const draft: FormDefinition = {
      ...publishedForm,
      id: 'form-draft',
      status: 'draft',
      moduleUrl: '/admin/locations',
      fields: [{
        id: 'district',
        fieldId: 'district_id',
        label: 'District',
        className: '',
        placeholder: '',
        defaultValue: '',
        type: 'cascading-select',
        parentFieldId: 'state_id',
        optionsApiUrl: '/districts/active/list',
        options: [],
        validations: [{ type: 'minlength', value: '2' }],
      }],
    }
    const requests = mockFormResponses([backendForm('form-draft', 'draft')])

    await adminFormBuilderApi.updateForm(draft)

    expect(requests[0].data).toMatchObject({
      moduleUrl: '/admin/locations',
      fields: [{
        parentFieldId: 'state_id',
        optionsApiUrl: '/districts/active/list',
        validations: [{ type: 'minlength', value: 2 }],
      }],
    })
  })

  it('drops an options API URL and parent field when the input type cannot use them', async () => {
    const draft: FormDefinition = {
      ...publishedForm,
      id: 'form-draft',
      status: 'draft',
      fields: [{
        id: 'name',
        fieldId: 'name',
        label: 'Name',
        className: '',
        placeholder: '',
        defaultValue: '',
        type: 'text',
        parentFieldId: 'state_id',
        optionsApiUrl: '/states/active/list',
        options: [],
        validations: [],
      }],
    }
    const requests = mockFormResponses([backendForm('form-draft', 'draft')])

    await adminFormBuilderApi.updateForm(draft)

    expect(requests[0].data).toMatchObject({
      fields: [{ fieldId: 'name', type: 'text' }],
    })
    expect(JSON.stringify(requests[0].data)).not.toContain('optionsApiUrl')
    expect(JSON.stringify(requests[0].data)).not.toContain('parentFieldId')
  })

  it('saves and reloads a field custom validation message', async () => {
    const draft: FormDefinition = {
      ...publishedForm,
      id: 'form-draft',
      status: 'draft',
      fields: [{
        id: 'name',
        fieldId: 'name',
        label: 'Name',
        className: '',
        placeholder: '',
        defaultValue: '',
        type: 'text',
        options: [],
        validations: [{ type: 'required', value: true, message: 'Enter your name' }],
      }],
    }
    const savedForm = {
      ...backendForm('form-draft', 'draft'),
      fields: [{
        fieldId: 'name',
        label: 'Name',
        type: 'text',
        validations: [{ type: 'required', value: true, message: 'Enter your name' }],
      }],
    }
    const requests = mockFormResponses([savedForm, [savedForm]])

    await adminFormBuilderApi.updateForm(draft)
    const [reloaded] = await adminFormBuilderApi.listForms()

    expect(requests[0].data).toMatchObject({
      fields: [{ validations: [{
        type: 'required',
        value: true,
        message: 'Enter your name',
        customMessage: 'Enter your name',
      }] }],
    })
    expect(reloaded.fields[0].validations[0].message).toBe('Enter your name')
  })

  it('saves a published form with one update that publishes the next version', async () => {
    const requests = mockFormResponses([
      backendForm('form-1', 'published'),
    ])

    const saved = await adminFormBuilderApi.updateForm(publishedForm)

    expect(requests.map(({ method, url }) => [method, url])).toEqual([
      ['PUT', '/forms/form-1'],
    ])
    expect(requests[0].data).toMatchObject({ formId: 'employee-information-form', seo: publishedForm.seo })
    expect(saved.version).toBe(3)
    expect(saved.status).toBe('published')
  })

  it('keeps an inactive form inactive when the update already returns that status', async () => {
    const requests = mockFormResponses([
      backendForm('form-1', 'inactive'),
    ])

    const saved = await adminFormBuilderApi.updateForm({ ...publishedForm, isActive: false })

    expect(requests.map(({ method, url }) => [method, url])).toEqual([
      ['PUT', '/forms/form-1'],
    ])
    expect(saved.isActive).toBe(false)
  })
})