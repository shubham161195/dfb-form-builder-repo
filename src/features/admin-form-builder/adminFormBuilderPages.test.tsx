import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { QueryClient, QueryClientProvider, type UseQueryResult } from '@tanstack/react-query'
import type { FormDefinition, InputTypeDefinition, Submission, ValidationDefinition } from './types'
import DashboardPage from './dashboard/DashboardPage'
import InputTypesPage from './input-types/InputTypesPage'
import ValidationsPage from './validations/ValidationsPage'
import FormsPage from './forms/FormsPage'
import { useInputTypesQuery, useJsEventsQuery, useValidationsQuery, useFormsQuery, useSubmissionsQuery } from './hooks/useAdminFormBuilderQueries'
import { useSaveInputTypeMutation, useSetInputTypeStatusMutation, useDeleteInputTypeMutation, useSaveValidationMutation, useSetValidationStatusMutation, useDeleteValidationMutation, useSaveFormMutation, useSetFormStatusMutation, useDeleteFormMutation } from './hooks/useAdminFormBuilderMutations'
import { checkModuleExists, createModule, getLatestModuleCreationJob, mapFormJsonFields } from './api/createModuleApi'
import { adminFormBuilderApi } from './api/adminFormBuilderApi'
import { useMenusTreeQuery } from '@/features/menus/hooks'
import { menuService } from '@/features/menus/services/menuService'
import { notificationService } from '@/services/notificationService'

vi.mock('./hooks/useAdminFormBuilderQueries', () => ({
  useInputTypesQuery: vi.fn(), useValidationsQuery: vi.fn(), useJsEventsQuery: vi.fn(), useFormsQuery: vi.fn(),
  useSubmissionsQuery: vi.fn(),
}))
vi.mock('./hooks/useAdminFormBuilderMutations', () => ({
  useSaveInputTypeMutation: vi.fn(), useSetInputTypeStatusMutation: vi.fn(), useDeleteInputTypeMutation: vi.fn(),
  useSaveValidationMutation: vi.fn(), useSetValidationStatusMutation: vi.fn(), useDeleteValidationMutation: vi.fn(),
  useSaveFormMutation: vi.fn(), useSetFormStatusMutation: vi.fn(), useDeleteFormMutation: vi.fn(),
}))
vi.mock('./api/createModuleApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./api/createModuleApi')>()
  return { ...actual, checkModuleExists: vi.fn(), createModule: vi.fn(), getLatestModuleCreationJob: vi.fn() }
})
vi.mock('@/features/menus/hooks', () => ({ useMenusTreeQuery: vi.fn() }))
vi.mock('@/features/menus/services/menuService', () => ({ menuService: { create: vi.fn() } }))

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  sessionStorage.removeItem('admin-form-builder:pending-frontend-module-navigation')
})

const inputTypes: InputTypeDefinition[] = [
  { id: 'input_text', name: 'Text', code: 'text', description: 'Text input', icon: 'T', supportedAttributes: [], status: 'active', createdAt: '', updatedAt: '' },
  { id: 'input_select', name: 'Select', code: 'select', description: 'Select input', icon: 'S', supportedAttributes: ['options'], status: 'active', createdAt: '', updatedAt: '' },
  { id: 'input_cascading_select', name: 'Cascading Select', code: 'cascading-select', description: 'Dependent select', icon: 'C', supportedAttributes: ['options'], status: 'active', createdAt: '', updatedAt: '' },
]
const validations: ValidationDefinition[] = [{ id: 'validation_required', name: 'Required', code: 'required', dataType: 'boolean', parameterSchema: '', defaultMessage: 'Required', applicableInputTypes: ['text'], status: 'active', createdAt: '', updatedAt: '' }]
const forms: FormDefinition[] = []
const submissions: Submission[] = []
const queryResult = <T,>(data: T) => ({ data, isLoading: false, isError: false, error: null, refetch: vi.fn() }) as unknown as UseQueryResult<T, Error>
const mutationResult = () => ({ isPending: false, mutate: vi.fn(), mutateAsync: vi.fn().mockResolvedValue(undefined) })

beforeEach(() => {
  vi.clearAllMocks()
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({
    exists: false,
    missing: [],
    route: '/admin/example',
  }), { status: 200 }))
  vi.mocked(checkModuleExists).mockResolvedValue(false)
  vi.mocked(getLatestModuleCreationJob).mockResolvedValue(null)
  vi.mocked(useInputTypesQuery).mockReturnValue(queryResult(inputTypes))
  vi.mocked(useValidationsQuery).mockReturnValue(queryResult(validations))
  vi.mocked(useJsEventsQuery).mockReturnValue(queryResult([]))
  vi.mocked(useFormsQuery).mockReturnValue(queryResult(forms))
  vi.mocked(useSubmissionsQuery).mockReturnValue(queryResult(submissions))
  vi.mocked(useMenusTreeQuery).mockReturnValue(queryResult([]) as never)
  vi.mocked(menuService.create).mockResolvedValue({} as never)
  vi.mocked(useSaveInputTypeMutation).mockReturnValue(mutationResult() as never)
  vi.mocked(useSetInputTypeStatusMutation).mockReturnValue(mutationResult() as never)
  vi.mocked(useDeleteInputTypeMutation).mockReturnValue(mutationResult() as never)
  vi.mocked(useSaveValidationMutation).mockReturnValue(mutationResult() as never)
  vi.mocked(useSetValidationStatusMutation).mockReturnValue(mutationResult() as never)
  vi.mocked(useDeleteValidationMutation).mockReturnValue(mutationResult() as never)
  vi.mocked(useSaveFormMutation).mockReturnValue(mutationResult() as never)
  vi.mocked(useSetFormStatusMutation).mockReturnValue(mutationResult() as never)
  vi.mocked(useDeleteFormMutation).mockReturnValue(mutationResult() as never)
})

function CurrentPath() {
  return <output aria-label="Current path">{useLocation().pathname}</output>
}

function renderPage(page: React.ReactNode) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={queryClient}><MemoryRouter><CurrentPath />{page}</MemoryRouter></QueryClientProvider>)
}

describe('API-backed admin form builder pages', () => {
  it('renders the dashboard from query data', () => {
    renderPage(<DashboardPage />)
    expect(screen.getByRole('heading', { name: 'Build from configuration' })).toBeInTheDocument()
  })
  it('renders input types from the API query', () => {
    renderPage(<InputTypesPage />)
    expect(screen.getByRole('heading', { name: 'Input types' })).toBeInTheDocument()
    expect(screen.getByText('text', { selector: 'code' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Download demo CSV' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Export CSV' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Import CSV' })).toBeInTheDocument()
  })
  it('renders validations from the API query', () => {
    renderPage(<ValidationsPage />)
    expect(screen.getByRole('heading', { name: 'Validation rules' })).toBeInTheDocument()
    expect(screen.getByText('Required', { selector: 'strong' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Download demo CSV' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Export CSV' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Import CSV' })).toBeInTheDocument()
  })
  it('imports multiple input types through the existing API and reports the result', async () => {
    const createInputType = vi.spyOn(adminFormBuilderApi, 'createInputType').mockResolvedValue(inputTypes[0])
    const file = new File([], 'input-types.csv', { type: 'text/csv' })
    Object.defineProperty(file, 'text', {
      value: async () => 'name,code,description,icon,supportedAttributes,status\nText,textarea,Short text,T,placeholder|className,active\nNumber,number,Numeric value,#,min|max,active',
    })
    const { container } = renderPage(<InputTypesPage />)
    const fileInput = container.querySelector('input[type="file"]')
    if (!(fileInput instanceof HTMLInputElement)) throw new Error('CSV upload input was not rendered')

    await userEvent.upload(fileInput, file)

    expect(await screen.findByText('Imported 2 row(s); 0 row(s) failed.')).toBeInTheDocument()
    expect(createInputType).toHaveBeenCalledTimes(2)
    expect(createInputType).toHaveBeenNthCalledWith(1, expect.objectContaining({
      name: 'Text',
      code: 'textarea',
      supportedAttributes: ['placeholder', 'className'],
      status: 'active',
    }))
  })
  it('skips input type codes already present or repeated in the CSV', async () => {
    const createInputType = vi.spyOn(adminFormBuilderApi, 'createInputType').mockResolvedValue(inputTypes[0])
    const file = new File([], 'duplicate-input-types.csv', { type: 'text/csv' })
    Object.defineProperty(file, 'text', {
      value: async () => [
        'name,code,description,icon,supportedAttributes,status',
        'Text duplicate,TEXT,Existing code,T,,active',
        'Text area,textarea,New code,T,,active',
        'Text area duplicate,TEXTAREA,Repeated code,T,,active',
      ].join('\n'),
    })
    const { container } = renderPage(<InputTypesPage />)
    const fileInput = container.querySelector('input[type="file"]')
    if (!(fileInput instanceof HTMLInputElement)) throw new Error('CSV upload input was not rendered')

    await userEvent.upload(fileInput, file)

    expect(await screen.findByText('Imported 1 row(s); 2 row(s) failed.')).toBeInTheDocument()
    expect(screen.getByText('Row 2: Duplicate input type code "TEXT"')).toBeInTheDocument()
    expect(screen.getByText('Row 4: Duplicate input type code "TEXTAREA"')).toBeInTheDocument()
    expect(createInputType).toHaveBeenCalledTimes(1)
    expect(createInputType).toHaveBeenCalledWith(expect.objectContaining({ code: 'textarea' }))
  })
  it('imports valid validation rows while reporting invalid JSON rows', async () => {
    const createValidation = vi.spyOn(adminFormBuilderApi, 'createValidation').mockResolvedValue(validations[0])
    const file = new File([], 'validations.csv', { type: 'text/csv' })
    Object.defineProperty(file, 'text', {
      value: async () => [
        'name,code,dataType,parameterSchema,defaultMessage,applicableInputTypes,status',
        'Maximum length,max_length,number,{},Too long,text,active',
        'Maximum length,max_length_invalid,number,{invalid},Too long,text,active',
      ].join('\n'),
    })
    const { container } = renderPage(<ValidationsPage />)
    const fileInput = container.querySelector('input[type="file"]')
    if (!(fileInput instanceof HTMLInputElement)) throw new Error('CSV upload input was not rendered')

    await userEvent.upload(fileInput, file)

    expect(await screen.findByText('Imported 1 row(s); 1 row(s) failed.')).toBeInTheDocument()
    expect(screen.getByText('Row 3: parameterSchema must contain valid JSON')).toBeInTheDocument()
    expect(createValidation).toHaveBeenCalledTimes(1)
    expect(createValidation).toHaveBeenCalledWith(expect.objectContaining({
      name: 'Maximum length',
      code: 'max_length',
      dataType: 'number',
      parameterSchema: '{}',
      applicableInputTypes: ['text'],
    }))
  })
  it('skips validation codes already present or repeated in the CSV', async () => {
    const createValidation = vi.spyOn(adminFormBuilderApi, 'createValidation').mockResolvedValue(validations[0])
    const file = new File([], 'duplicate-validations.csv', { type: 'text/csv' })
    Object.defineProperty(file, 'text', {
      value: async () => [
        'name,code,dataType,parameterSchema,defaultMessage,applicableInputTypes,status',
        'Required duplicate,REQUIRED,boolean,{},Required,text,active',
        'Maximum length,max_length,number,{},Too long,text,active',
        'Maximum length duplicate,MAX_LENGTH,number,{},Too long,text,active',
      ].join('\n'),
    })
    const { container } = renderPage(<ValidationsPage />)
    const fileInput = container.querySelector('input[type="file"]')
    if (!(fileInput instanceof HTMLInputElement)) throw new Error('CSV upload input was not rendered')

    await userEvent.upload(fileInput, file)

    expect(await screen.findByText('Imported 1 row(s); 2 row(s) failed.')).toBeInTheDocument()
    expect(screen.getByText('Row 2: Duplicate validation code "REQUIRED"')).toBeInTheDocument()
    expect(screen.getByText('Row 4: Duplicate validation code "MAX_LENGTH"')).toBeInTheDocument()
    expect(createValidation).toHaveBeenCalledTimes(1)
    expect(createValidation).toHaveBeenCalledWith(expect.objectContaining({ code: 'max_length' }))
  })
  it('renders forms from the API query', () => {
    renderPage(<FormsPage />)
    expect(screen.getByRole('heading', { name: 'Form definitions' })).toBeInTheDocument()
    expect(screen.getByText('No forms yet. Create the first configuration.')).toBeInTheDocument()
  })
  it('updates published form active status from the list', async () => {
    const setStatus = mutationResult()
    vi.mocked(useSetFormStatusMutation).mockReturnValue(setStatus as never)
    vi.mocked(useFormsQuery).mockReturnValue(queryResult([
      {
        id: 'form-active', formId: 'active-form', formName: 'Active Form', description: '', version: 1,
        status: 'published', isActive: true, fields: [], createdAt: '', updatedAt: '',
      },
      {
        id: 'form-inactive', formId: 'inactive-form', formName: 'Inactive Form', description: '', version: 2,
        status: 'published', isActive: false, fields: [], createdAt: '', updatedAt: '',
      },
      {
        id: 'form-draft', formId: 'draft-form', formName: 'Draft Form', description: '', version: 1,
        status: 'draft', fields: [], createdAt: '', updatedAt: '',
      },
    ]))
    const user = userEvent.setup()

    renderPage(<FormsPage />)

    await user.click(within(screen.getByRole('row', { name: /Active Form/ })).getByRole('button', { name: 'Deactivate' }))
    await user.click(within(screen.getByRole('row', { name: /Inactive Form/ })).getByRole('button', { name: 'Activate' }))

    expect(setStatus.mutate).toHaveBeenNthCalledWith(1, { formId: 'form-active', status: 'inactive' })
    expect(setStatus.mutate).toHaveBeenNthCalledWith(2, { formId: 'form-inactive', status: 'active' })
    expect(within(screen.getByRole('row', { name: /Draft Form/ })).queryByRole('button', { name: /Activate|Deactivate/ })).not.toBeInTheDocument()
  })
  it('cancels form deletion or confirms it for the selected form', async () => {
    const remove = mutationResult()
    vi.mocked(useDeleteFormMutation).mockReturnValue(remove as never)
    vi.mocked(useFormsQuery).mockReturnValue(queryResult([{
      id: 'form-delete', formId: 'contact-form', formName: 'Contact Form', description: '', version: 1,
      status: 'draft', fields: [], createdAt: '', updatedAt: '',
    }]))
    const user = userEvent.setup()

    renderPage(<FormsPage />)
    await user.click(within(screen.getByRole('row', { name: /Contact Form/ })).getByRole('button', { name: 'Delete' }))

    const dialog = screen.getByRole('dialog', { name: 'Delete form' })
    expect(within(dialog).getByText(/Permanently delete "Contact Form"/)).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    expect(remove.mutateAsync).not.toHaveBeenCalled()

    await user.click(within(screen.getByRole('row', { name: /Contact Form/ })).getByRole('button', { name: 'Delete' }))
    await user.click(within(screen.getByRole('dialog', { name: 'Delete form' })).getByRole('button', { name: 'Delete' }))

    await waitFor(() => expect(remove.mutateAsync).toHaveBeenCalledWith('form-delete'))
    expect(screen.queryByRole('dialog', { name: 'Delete form' })).not.toBeInTheDocument()
  })
  it('authors and publishes a form with SEO metadata and select options', async () => {
    const save = mutationResult()
    vi.mocked(useSaveFormMutation).mockReturnValue(save as never)
    const user = userEvent.setup()

    renderPage(<FormsPage />)
    await user.click(screen.getByRole('button', { name: 'Create form' }))
    await user.type(screen.getByLabelText('Form name'), 'Service Request')
    await user.type(screen.getByLabelText('Description'), 'Request a service')
    await user.type(screen.getByLabelText('Module URL'), '/admin/service-requests')
    await user.click(screen.getByRole('checkbox', { name: 'Enable SEO metadata' }))
    await user.type(screen.getByLabelText('SEO title'), 'Service request')
    await user.type(screen.getByLabelText('SEO description'), 'Submit a service request')
    await user.type(screen.getByLabelText('SEO keywords'), 'service, request')

    await user.click(screen.getByRole('button', { name: 'Add field' }))
    await user.type(screen.getByLabelText('Field ID'), 'request_type')
    await user.type(screen.getByLabelText('Label'), 'Request type')
    await user.selectOptions(screen.getByLabelText('Input type'), 'select')
    const options = screen.getByRole('group', { name: 'Select options' })
    await user.click(within(options).getByRole('button', { name: 'Add option' }))
    await user.type(within(options).getByLabelText('Label'), 'Maintenance')
    await user.type(within(options).getByLabelText('Value'), 'maintenance')
    await user.click(screen.getByRole('button', { name: 'Preview form' }))
    expect(screen.getAllByRole('heading', { name: 'Service Request' })).toHaveLength(2)
    expect(screen.getByText('Request a service')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Edit builder' }))
    await user.click(screen.getByRole('button', { name: 'Publish' }))

    await waitFor(() => expect(save.mutateAsync).toHaveBeenCalledWith(expect.objectContaining({
      publish: true,
      supportedByType: expect.objectContaining({ select: ['options'] }),
      form: expect.objectContaining({
        formName: 'Service Request',
        formId: 'service-request-form',
        moduleUrl: '/admin/service-requests',
        seo: {
          enabled: true,
          title: 'Service request',
          description: 'Submit a service request',
          keywords: 'service, request',
        },
        fields: [expect.objectContaining({
          fieldId: 'request_type',
          type: 'select',
          options: [{ label: 'Maintenance', value: 'maintenance' }],
        })],
      }),
    })))
    expect(screen.getByRole('heading', { name: 'Form definitions' })).toBeInTheDocument()
  }, 15_000)
  it('reorders and removes fields in the generated form schema', async () => {
    const user = userEvent.setup()

    renderPage(<FormsPage />)
    await user.click(screen.getByRole('button', { name: 'Create form' }))
    await user.type(screen.getByLabelText('Form name'), 'Order Test')
    await user.type(screen.getByLabelText('Module URL'), '/admin/order-tests')
    await user.click(screen.getByRole('button', { name: 'Add field' }))
    await user.type(screen.getByLabelText('Field ID'), 'first')
    await user.type(screen.getByLabelText('Label'), 'First')
    await user.click(screen.getByRole('button', { name: 'Add field' }))
    await user.type(screen.getByLabelText('Field ID'), 'second')
    await user.type(screen.getByLabelText('Label'), 'Second')

    await user.click(screen.getByRole('button', { name: 'Move up' }))
    const json = screen.getByRole('heading', { name: 'Generated JSON' }).nextElementSibling?.textContent ?? ''
    expect(json.indexOf('"fieldId": "second"')).toBeLessThan(json.indexOf('"fieldId": "first"'))

    await user.click(screen.getByRole('button', { name: 'Delete' }))
    const updatedJson = screen.getByRole('heading', { name: 'Generated JSON' }).nextElementSibling?.textContent ?? ''
    expect(updatedJson).toContain('"fieldId": "first"')
    expect(updatedJson).not.toContain('"fieldId": "second"')
  })
  it('rejects incomplete, duplicate, malformed, and unconfigured fields before saving', async () => {
    const save = mutationResult()
    const error = vi.spyOn(notificationService, 'error')
    vi.mocked(useSaveFormMutation).mockReturnValue(save as never)
    vi.mocked(useValidationsQuery).mockReturnValue(queryResult([
      ...validations,
      {
        id: 'validation-minlength', name: 'Minimum Length', code: 'minlength', dataType: 'number',
        parameterSchema: '{"value":"number"}', defaultMessage: 'Too short', applicableInputTypes: ['text'],
        status: 'active', createdAt: '', updatedAt: '',
      },
    ]))
    const user = userEvent.setup()

    renderPage(<FormsPage />)
    await user.click(screen.getByRole('button', { name: 'Create form' }))
    await user.type(screen.getByLabelText('Form name'), 'Validation Test')
    await user.type(screen.getByLabelText('Module URL'), '/admin/validation-tests')
    await user.click(screen.getByRole('button', { name: 'Add field' }))
    const submit = () => user.click(screen.getByRole('button', { name: 'Save draft' }))

    await submit()
    expect(error).toHaveBeenLastCalledWith('Each field needs a Field ID and Label')
    await user.type(screen.getByLabelText('Field ID'), 'bad id')
    await user.type(screen.getByLabelText('Label'), 'First field')
    await submit()
    expect(error).toHaveBeenLastCalledWith(expect.stringContaining('must start with a letter'))

    await user.clear(screen.getByLabelText('Field ID'))
    await user.type(screen.getByLabelText('Field ID'), 'name')
    await user.click(screen.getByRole('button', { name: 'Add field' }))
    await user.type(screen.getByLabelText('Field ID'), 'NAME')
    await user.type(screen.getByLabelText('Label'), 'Duplicate field')
    await submit()
    expect(error).toHaveBeenLastCalledWith('Field IDs must be unique')

    await user.clear(screen.getByLabelText('Field ID'))
    await user.type(screen.getByLabelText('Field ID'), 'country')
    await user.click(screen.getByRole('checkbox', { name: 'Minimum Length' }))
    await user.clear(screen.getByRole('spinbutton', { name: 'Minimum Length parameter' }))
    await submit()
    expect(error).toHaveBeenLastCalledWith(expect.stringContaining('valid numeric parameter'))

    await user.click(screen.getByRole('checkbox', { name: 'Minimum Length' }))
    await user.selectOptions(screen.getByLabelText('Input type'), 'select')
    const options = screen.getByRole('group', { name: 'Select options' })
    await user.click(within(options).getByRole('button', { name: 'Add option' }))
    await submit()
    expect(error).toHaveBeenLastCalledWith(expect.stringContaining('Complete every option label and value'))

    await user.selectOptions(screen.getByLabelText('Input type'), 'cascading-select')
    await submit()
    expect(error).toHaveBeenLastCalledWith(expect.stringContaining('Configure a parent field and options API URL'))
    expect(save.mutateAsync).not.toHaveBeenCalled()
  }, 15_000)
  it('edits published forms while keeping the generated id and name read-only', async () => {
    vi.mocked(useFormsQuery).mockReturnValue(queryResult([{
      id: 'form-1', formId: 'employee-information-form', formName: 'Employee Information', description: '', version: 2,
      status: 'published', isActive: true, moduleUrl: '/admin/employee-information', fields: [], createdAt: '', updatedAt: '',
    }]))

    renderPage(<FormsPage />)
    await userEvent.click(screen.getByRole('button', { name: 'Edit' }))

    expect(screen.getByLabelText('Form ID')).toHaveValue('employee-information-form')
    expect(screen.getByLabelText('Form ID')).toHaveAttribute('readonly')
    expect(screen.getByLabelText('Form name')).toHaveAttribute('readonly')
  })
  it('saves published form changes while preserving the form identity', async () => {
    const save = mutationResult()
    vi.mocked(useSaveFormMutation).mockReturnValue(save as never)
    vi.mocked(useFormsQuery).mockReturnValue(queryResult([{
      id: 'form-published', formId: 'published-contact-form', formName: 'Published Contact', description: 'Old description',
      moduleUrl: '/admin/published-contacts', version: 3, status: 'published', isActive: true,
      fields: [], createdAt: '', updatedAt: '',
    }]))
    const user = userEvent.setup()

    renderPage(<FormsPage />)
    await user.click(screen.getByRole('button', { name: 'Edit' }))
    await user.clear(screen.getByLabelText('Description'))
    await user.type(screen.getByLabelText('Description'), 'Updated description')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(save.mutateAsync).toHaveBeenCalledWith(expect.objectContaining({
      publish: false,
      form: expect.objectContaining({
        id: 'form-published',
        formId: 'published-contact-form',
        formName: 'Published Contact',
        description: 'Updated description',
        moduleUrl: '/admin/published-contacts',
        version: 3,
        status: 'published',
      }),
    })))
  })
  it('requires a form name and valid module URL before saving', async () => {
    const save = mutationResult()
    const error = vi.spyOn(notificationService, 'error')
    vi.mocked(useSaveFormMutation).mockReturnValue(save as never)
    renderPage(<FormsPage />)
    await userEvent.click(screen.getByRole('button', { name: 'Create form' }))
    await userEvent.click(screen.getByRole('button', { name: 'Save draft' }))
    expect(error).toHaveBeenLastCalledWith('Form name is required')
    expect(save.mutateAsync).not.toHaveBeenCalled()

    await userEvent.type(screen.getByLabelText('Form name'), 'Location Test')
    await userEvent.click(screen.getByRole('button', { name: 'Save draft' }))
    expect(error).toHaveBeenLastCalledWith('Module URL is required')
    expect(screen.getByLabelText('Module URL')).toBeInTheDocument()

    await userEvent.type(screen.getByLabelText('Module URL'), '/public/forms')
    await userEvent.click(screen.getByRole('button', { name: 'Save draft' }))
    expect(error).toHaveBeenLastCalledWith(expect.stringContaining('Module URL must be an admin page route'))
    expect(save.mutateAsync).not.toHaveBeenCalled()
  })
  it('saves field defaults and form-specific validation messages', async () => {
    const save = mutationResult()
    vi.mocked(useSaveFormMutation).mockReturnValue(save as never)
    vi.mocked(useInputTypesQuery).mockReturnValue(queryResult([
      { ...inputTypes[0], supportedAttributes: ['defaultValue'] },
      ...inputTypes.slice(1),
    ]))

    renderPage(<FormsPage />)
    await userEvent.click(screen.getByRole('button', { name: 'Create form' }))
    await userEvent.type(screen.getByLabelText('Form name'), 'Contact Form')
    await userEvent.type(screen.getByLabelText('Module URL'), '/admin/contact-forms')
    await userEvent.click(screen.getByRole('button', { name: 'Add field' }))
    await userEvent.type(screen.getByLabelText('Field ID'), 'name')
    await userEvent.type(screen.getByLabelText('Label'), 'Name')
    await userEvent.type(screen.getByLabelText('Default value'), 'Guest')
    await userEvent.click(screen.getByRole('checkbox', { name: 'Required' }))
    await userEvent.clear(screen.getByLabelText('Custom message (Required)'))
    await userEvent.type(screen.getByLabelText('Custom message (Required)'), 'Please enter your name')
    expect(screen.getByRole('heading', { name: 'Generated JSON' }).nextElementSibling).toHaveTextContent('"message": "Please enter your name"')
    expect(screen.getByRole('heading', { name: 'Generated JSON' }).nextElementSibling).toHaveTextContent('"customMessage": "Please enter your name"')
    await userEvent.click(screen.getByRole('button', { name: 'Save draft' }))

    await waitFor(() => expect(save.mutateAsync).toHaveBeenCalledWith(expect.objectContaining({
      form: expect.objectContaining({
        fields: [expect.objectContaining({
          fieldId: 'name',
          defaultValue: 'Guest',
          validations: [expect.objectContaining({
            type: 'required',
            message: 'Please enter your name',
          })],
        })],
      }),
    })))
  }, 15_000)
  it('saves numeric validation parameters as numbers', async () => {
    const save = mutationResult()
    vi.mocked(useSaveFormMutation).mockReturnValue(save as never)
    vi.mocked(useValidationsQuery).mockReturnValue(queryResult([{
      id: 'validation-minlength',
      name: 'Minimum Length',
      code: 'minlength',
      dataType: 'number',
      parameterSchema: '{"value":"number"}',
      defaultMessage: 'Must contain at least {value} characters',
      applicableInputTypes: ['text'],
      status: 'active',
      createdAt: '',
      updatedAt: '',
    }]))

    renderPage(<FormsPage />)
    await userEvent.click(screen.getByRole('button', { name: 'Create form' }))
    await userEvent.type(screen.getByLabelText('Form name'), 'Length Validation Test')
    await userEvent.type(screen.getByLabelText('Module URL'), '/admin/length-validation-tests')
    await userEvent.click(screen.getByRole('button', { name: 'Add field' }))
    await userEvent.type(screen.getByLabelText('Field ID'), 'display_name')
    await userEvent.type(screen.getByLabelText('Label'), 'Display name')
    await userEvent.click(screen.getByRole('checkbox', { name: 'Minimum Length' }))
    await userEvent.clear(screen.getByRole('spinbutton', { name: 'Minimum Length parameter' }))
    await userEvent.type(screen.getByRole('spinbutton', { name: 'Minimum Length parameter' }), '3')
    expect(screen.getByRole('heading', { name: 'Generated JSON' }).nextElementSibling).toHaveTextContent('"value": 3')
    expect(screen.getByRole('heading', { name: 'Generated JSON' }).nextElementSibling).toHaveTextContent('"message": "Must contain at least {value} characters"')
    await userEvent.click(screen.getByRole('button', { name: 'Save draft' }))

    await waitFor(() => expect(save.mutateAsync).toHaveBeenCalledWith(expect.objectContaining({
      publish: false,
      form: expect.objectContaining({
        fields: [expect.objectContaining({
          fieldId: 'display_name',
          validations: [expect.objectContaining({
            type: 'minlength',
            value: 3,
            message: 'Must contain at least {value} characters',
          })],
        })],
      }),
    })))
  }, 15_000)
  it('keeps an existing form ID stable when editing a draft form name', async () => {
    const save = mutationResult()
    vi.mocked(useSaveFormMutation).mockReturnValue(save as never)
    vi.mocked(useFormsQuery).mockReturnValue(queryResult([{
      id: 'form-existing',
      formId: 'stable-contact-form',
      formName: 'Contact',
      description: '',
      moduleUrl: '/admin/contact',
      version: 1,
      status: 'draft',
      fields: [],
      createdAt: '',
      updatedAt: '',
    }]))

    renderPage(<FormsPage />)
    await userEvent.click(screen.getByRole('button', { name: 'Edit' }))
    expect(screen.getByLabelText('Form ID')).toHaveValue('stable-contact-form')
    await userEvent.clear(screen.getByLabelText('Form name'))
    await userEvent.type(screen.getByLabelText('Form name'), 'Updated Contact')
    expect(screen.getByLabelText('Form ID')).toHaveValue('stable-contact-form')
    expect(screen.getByRole('heading', { name: 'Generated JSON' }).nextElementSibling).toHaveTextContent('"formId": "stable-contact-form"')
    await userEvent.click(screen.getByRole('button', { name: 'Save draft' }))

    await waitFor(() => expect(save.mutateAsync).toHaveBeenCalledWith(expect.objectContaining({
      form: expect.objectContaining({
        formName: 'Updated Contact',
        formId: 'stable-contact-form',
      }),
    })))
  }, 15_000)
  it('allows changing module URL on edits and saves cascading field configuration', async () => {
    const save = mutationResult()
    vi.mocked(useSaveFormMutation).mockReturnValue(save as never)
    vi.mocked(useFormsQuery).mockReturnValue(queryResult([{
      id: 'form-draft',
      formId: 'location-test-form',
      formName: 'Location Test',
      description: '',
      moduleUrl: '/admin/location-tests',
      version: 1,
      status: 'draft',
      fields: [],
      createdAt: '',
      updatedAt: '',
    }]))
    renderPage(<FormsPage />)
    await userEvent.click(screen.getByRole('button', { name: 'Edit' }))
    await userEvent.clear(screen.getByLabelText('Module URL'))
    await userEvent.type(screen.getByLabelText('Module URL'), '/admin/location-records')

    await userEvent.click(screen.getByRole('button', { name: 'Add field' }))
    await userEvent.type(screen.getByLabelText('Field ID'), 'state_id')
    await userEvent.type(screen.getByLabelText('Label'), 'States')
    await userEvent.selectOptions(screen.getByLabelText('Input type'), 'select')
    expect(screen.getByLabelText('Options API URL')).toBeInTheDocument()
    expect(screen.getByText('Select options')).toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Options API URL'), '/states/active/list')
    expect(screen.queryByText('Select options')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Add field' }))
    await userEvent.type(screen.getByLabelText('Field ID'), 'district_id')
    await userEvent.type(screen.getByLabelText('Label'), 'District')
    await userEvent.selectOptions(screen.getByLabelText('Input type'), 'cascading-select')
    expect(screen.getByLabelText('Options API URL')).toBeInTheDocument()
    expect(screen.queryByText('Select options')).not.toBeInTheDocument()
    await userEvent.type(screen.getByLabelText('Options API URL'), '/districts/active/list')
    await userEvent.selectOptions(screen.getByLabelText('Parent field'), 'state_id')
    await userEvent.click(screen.getByRole('button', { name: 'Save draft' }))

    await waitFor(() => expect(save.mutateAsync).toHaveBeenCalledWith(expect.objectContaining({
      publish: false,
      form: expect.objectContaining({
        moduleUrl: '/admin/location-records',
        fields: expect.arrayContaining([
          expect.objectContaining({ fieldId: 'district_id', optionsApiUrl: '/districts/active/list', parentFieldId: 'state_id' }),
        ]),
      }),
    })))
  }, 15_000)
  it('creates the backend module first, then scaffolds and navigates after backend confirmation', async () => {
    vi.mocked(useFormsQuery).mockReturnValue(queryResult([{
      id: 'form-1', formId: 'employee-information-form', formName: 'Employee Information', description: '', moduleUrl: '/admin/qa-employee-records', version: 2,
      status: 'published', isActive: true, fields: [
        { id: 'field-1', fieldId: 'employee_name', label: 'Employee name', className: '', placeholder: '', defaultValue: '', type: 'text', options: [], validations: [] },
        { id: 'field-2', fieldId: 'age', label: 'Age', className: '', placeholder: '', defaultValue: '', type: 'number', options: [], validations: [] },
      ], createdAt: '', updatedAt: '',
    }]))
    vi.mocked(createModule).mockResolvedValue({ job_id: 'job-1', module_name: 'employeeInformation', status: 'queued', created_at: '', updated_at: '', status_url: '/api/v1/forms/module_creation/job-1', fields_list: [] })
    vi.mocked(getLatestModuleCreationJob)
      .mockResolvedValueOnce(null)
      .mockResolvedValue({ job_id: 'job-1', module_name: 'employeeInformation', status: 'completed', created_at: '', updated_at: '', status_url: '', fields_list: [] })
    let frontendExists = false
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (_input, init) => {
      if (init?.method === 'POST') {
        frontendExists = true
        // ***** Start Form Builder Testing *****
        return new Response(JSON.stringify({ message: 'Scaffolded', route: '/admin/qa-employee-records' }), { status: 200 })
        // **** End Form Builder Testing ****
      }
      return new Response(JSON.stringify({ exists: frontendExists, missing: [], route: '/admin/qa-employee-records' }), { status: 200 })
    })
    vi.mocked(useMenusTreeQuery).mockReturnValue(queryResult([{
      id: '10', name: 'Administration', route: '/admin', parent: null, parent_id: null,
      sort_order: 1, is_active: true, created_at: '', updated_at: '',
    }]) as never)
    const user = userEvent.setup()

    renderPage(<FormsPage />)
    await waitFor(() => expect(screen.getByRole('button', { name: 'Create Module' })).toBeEnabled())
    await user.click(screen.getByRole('button', { name: 'Create Module' }))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Create Module' }))

    await waitFor(() => expect(createModule).toHaveBeenCalledWith({
      module_name: 'employeeInformation',
      form_id: 'form-1',
      module_url: '/admin/qa-employee-records',
      moduleUrl: '/admin/qa-employee-records',
      fields: [
        { name: 'employee_name', type: 'string', required: false },
        { name: 'age', type: 'number', required: false },
      ],
    }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Create Frontend Module' })).toBeInTheDocument()
    // ***** Start Form Builder Testing *****
    expect(screen.getByText('Backend module created, database migration applied, and server restarted.')).toBeInTheDocument()
    // **** End Form Builder Testing ****
    expect(mapFormJsonFields([{ fieldId: 'active', type: 'checkbox' }])).toEqual([
      { name: 'active', type: 'boolean', required: true },
    ])
    await user.click(screen.getByRole('button', { name: 'Create Frontend Module' }))
    const frontendDialog = screen.getByRole('dialog')
    expect(screen.getByRole('radio', { name: 'Open in popup' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Open as separate pages' })).not.toBeChecked()
    expect(screen.getByLabelText('Name')).toHaveValue('Employee Information')
    // ***** Start Form Builder Testing *****
    expect(screen.getByLabelText('Route')).toHaveValue('/admin/qa-employee-records')
    expect(screen.getByLabelText('Route')).toHaveAttribute('readonly')
    // **** End Form Builder Testing ****
    expect(screen.getByLabelText('Sort Order')).toHaveValue(1)
    expect(screen.getByLabelText('Is Active')).toBeChecked()
    await user.clear(screen.getByLabelText('Name'))
    await user.type(screen.getByLabelText('Name'), 'Employee Directory')
    await user.selectOptions(screen.getByLabelText('Parent menu'), '10')
    await user.clear(screen.getByLabelText('Sort Order'))
    await user.type(screen.getByLabelText('Sort Order'), '3')
    await user.click(within(frontendDialog).getByRole('button', { name: 'Create Frontend Module' }))
    await waitFor(() => expect(menuService.create).toHaveBeenCalledWith({
      name: 'Employee Directory',
      // ***** Start Form Builder Testing *****
      route: '/admin/qa-employee-records',
      parent_id: 10,
      sort_order: 3,
      is_active: true,
    }))
    // **** End Form Builder Testing ****
    const scaffoldPostIndex = fetchMock.mock.calls.findIndex(([, init]) => init?.method === 'POST')
    // ***** Start Form Builder Testing *****
    expect(fetchMock.mock.invocationCallOrder[scaffoldPostIndex]).toBeLessThan(vi.mocked(menuService.create).mock.invocationCallOrder[0])
    // **** End Form Builder Testing ****
    expect(screen.getByLabelText('Current path')).toHaveTextContent('/')
    const scaffoldCall = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST')
    expect(scaffoldCall?.[0]).toBe('/__dev/scaffold-module')
    expect(scaffoldCall?.[1]).toEqual(expect.objectContaining({
      method: 'POST',
      body: expect.stringContaining('employeeInformation'),
    }))
    expect(scaffoldCall?.[1]?.body).toContain('"displayName":"Employee Directory"')
    // ***** Start Form Builder Testing *****
    expect(scaffoldCall?.[1]?.body).toContain('"moduleUrl":"/admin/qa-employee-records"')
    // **** End Form Builder Testing ****
    // ***** Start Form Builder Testing *****
    await waitFor(() => expect(screen.getByLabelText('Current path')).toHaveTextContent('/admin/qa-employee-records'), { timeout: 5000 })
    // **** End Form Builder Testing ****
  }, 20_000)
  it('shows frontend creation as complete when generated artifacts already exist after reload', async () => {
    vi.mocked(useFormsQuery).mockReturnValue(queryResult([{
      id: 'form-restored', formId: 'employee-information-form', formName: 'Employee Information', description: '', moduleUrl: '/admin/employee-informations', version: 1,
      status: 'published', isActive: true, fields: [
        { id: 'field-1', fieldId: 'employee_name', label: 'Employee name', className: '', placeholder: '', defaultValue: '', type: 'text', options: [], validations: [] },
      ], createdAt: '', updatedAt: '',
    }]))
    vi.mocked(getLatestModuleCreationJob).mockResolvedValue({
      job_id: 'persisted-job',
      module_name: 'employeeInformation',
      status: 'completed',
      created_at: '',
      updated_at: '',
      status_url: '',
      fields_list: [],
    })
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({
      exists: true,
      missing: [],
      route: '/admin/employee-informations',
    }), { status: 200 }))

    renderPage(<FormsPage />)

    expect(await screen.findByText('Frontend module created')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Create Frontend Module' })).not.toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith('/__dev/scaffold-module?name=employeeInformation&moduleUrl=%2Fadmin%2Femployee-informations')
    await userEvent.click(screen.getByRole('button', { name: 'Open Employee Information module' }))
    expect(screen.getByLabelText('Current path')).toHaveTextContent('/admin/employee-informations')
  })
  it('shows frontend creation after reload when the backend reports a completed job', async () => {
    vi.mocked(useFormsQuery).mockReturnValue(queryResult([{
      id: 'form-restored', formId: 'employee-information-form', formName: 'Employee Information', description: '', moduleUrl: '/admin/employee-informations', version: 1,
      status: 'published', isActive: true, fields: [
        { id: 'field-1', fieldId: 'employee_name', label: 'Employee name', className: '', placeholder: '', defaultValue: '', type: 'text', options: [], validations: [] },
      ], createdAt: '', updatedAt: '',
    }]))
    vi.mocked(getLatestModuleCreationJob).mockResolvedValue({
      job_id: 'persisted-job',
      module_name: 'employeeInformation',
      status: 'completed',
      created_at: '',
      updated_at: '',
      status_url: '/api/v1/forms/module_creation/persisted-job',
      fields_list: [],
    })
    const user = userEvent.setup()
    let frontendExists = false
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (_input, init) => {
      if (init?.method === 'POST') {
        frontendExists = true
        return new Response(JSON.stringify({ message: 'Scaffolded', route: '/admin/employee-informations' }), { status: 200 })
      }
      return new Response(JSON.stringify({ exists: frontendExists, missing: [], route: '/admin/employee-informations' }), { status: 200 })
    })

    renderPage(<FormsPage />)

    expect(await screen.findByRole('button', { name: 'Create Frontend Module' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Create Module' })).not.toBeInTheDocument()
    expect(createModule).not.toHaveBeenCalled()
    expect(getLatestModuleCreationJob).toHaveBeenCalledWith('form-restored', 'employeeInformation')

    await user.click(screen.getByRole('button', { name: 'Create Frontend Module' }))
    const frontendDialog = screen.getByRole('dialog')
    await user.click(within(frontendDialog).getByRole('radio', { name: 'Open as separate pages' }))
    expect(within(frontendDialog).getByText('Create: /admin/employee-informations/create · Edit: /admin/employee-informations/edit/:id')).toBeInTheDocument()
    await user.click(within(frontendDialog).getByRole('button', { name: 'Create Frontend Module' }))
    const scaffoldCall = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST')
    expect(scaffoldCall?.[0]).toBe('/__dev/scaffold-module')
    expect(scaffoldCall?.[1]).toEqual(expect.objectContaining({
      body: expect.stringContaining('employeeInformation'),
    }))
    expect(scaffoldCall?.[1]?.body).toContain('"formPresentation":"page"')
  })
  it('disables creation after the backend confirms that the module already exists', async () => {
    vi.mocked(useFormsQuery).mockReturnValue(queryResult([{
      id: 'form-duplicate', formId: 'product-information-form', formName: 'Product Information', description: '', version: 1,
      status: 'published', isActive: true, fields: [
        { id: 'field-1', fieldId: 'product_name', label: 'Product name', className: '', placeholder: '', defaultValue: '', type: 'text', options: [], validations: [] },
      ], createdAt: '', updatedAt: '',
    }]))
    vi.mocked(checkModuleExists).mockResolvedValue(true)
    const fetchMock = vi.spyOn(globalThis, 'fetch')

    renderPage(<FormsPage />)

    expect(await screen.findByText('Backend module created, database migration applied, and server restarted.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Create Module' })).not.toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'Create Frontend Module' })).toBeInTheDocument()
    expect(checkModuleExists).toHaveBeenCalledWith('productInformation')
    expect(createModule).not.toHaveBeenCalled()
    expect(fetchMock).toHaveBeenCalled()
  })
  it('handles a duplicate conflict from module creation if another request wins the race', async () => {
    vi.mocked(useFormsQuery).mockReturnValue(queryResult([{
      id: 'form-race', formId: 'product-information-form', formName: 'Product Information', description: '', version: 1,
      status: 'published', isActive: true, fields: [
        { id: 'field-1', fieldId: 'product_name', label: 'Product name', className: '', placeholder: '', defaultValue: '', type: 'text', options: [], validations: [] },
      ], createdAt: '', updatedAt: '',
    }]))
    vi.mocked(checkModuleExists).mockResolvedValueOnce(false).mockResolvedValue(true)
    vi.mocked(createModule).mockRejectedValue(new Error('Module already exists'))
    const user = userEvent.setup()

    renderPage(<FormsPage />)
    await waitFor(() => expect(screen.getByRole('button', { name: 'Create Module' })).toBeEnabled())
    await user.click(await screen.findByRole('button', { name: 'Create Module' }))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Create Module' }))

    await waitFor(() => expect(screen.queryByRole('button', { name: 'Create Module' })).not.toBeInTheDocument())
    expect(await screen.findByRole('button', { name: 'Create Frontend Module' })).toBeInTheDocument()
  })
  it('retries failed frontend scaffolding without reposting backend module creation', async () => {
    vi.mocked(useFormsQuery).mockReturnValue(queryResult([{
      id: 'form-retry', formId: 'product-information-form', formName: 'Product Information', description: '', moduleUrl: '/admin/product-informations', version: 1,
      status: 'published', isActive: true, fields: [
        { id: 'field-1', fieldId: 'product_name', label: 'Product name', className: '', placeholder: '', defaultValue: '', type: 'text', options: [], validations: [] },
      ], createdAt: '', updatedAt: '',
    }]))
    vi.mocked(createModule).mockResolvedValue({ job_id: 'job-2', module_name: 'productInformation', status: 'queued', created_at: '', updated_at: '', status_url: '/api/v1/forms/module_creation/job-2', fields_list: [] })
    vi.mocked(getLatestModuleCreationJob)
      .mockResolvedValueOnce(null)
      .mockResolvedValue({ job_id: 'job-2', module_name: 'productInformation', status: 'completed', created_at: '', updated_at: '', status_url: '', fields_list: [] })
    let scaffoldAttempts = 0
    let frontendExists = false
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (_input, init) => {
      if (init?.method !== 'POST') {
        return new Response(JSON.stringify({ exists: frontendExists, missing: [], route: '/admin/product-informations' }), { status: 200 })
      }
      scaffoldAttempts += 1
      if (scaffoldAttempts === 1) throw new Error('Scaffold server unavailable')
      frontendExists = true
      return new Response(JSON.stringify({ message: 'Scaffolded', route: '/admin/product-informations' }), { status: 200 })
    })
    const user = userEvent.setup()

    renderPage(<FormsPage />)
    await waitFor(() => expect(screen.getByRole('button', { name: 'Create Module' })).toBeEnabled())
    await user.click(screen.getByRole('button', { name: 'Create Module' }))
    const dialog = screen.getByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Create Module' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await user.click(await screen.findByRole('button', { name: 'Create Frontend Module' }))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Create Frontend Module' }))
    await screen.findByRole('button', { name: 'Retry Frontend Module' })
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Create Frontend Module' }))

    await waitFor(() => expect(createModule).toHaveBeenCalledTimes(1))
    expect(fetchMock.mock.calls.filter(([, init]) => init?.method === 'POST')).toHaveLength(2)
    await waitFor(() => expect(screen.getByLabelText('Current path')).toHaveTextContent('/admin/product-informations'), { timeout: 5000 })
  }, 20_000)
  it('renders API failure and retry UI', () => {
    vi.mocked(useSubmissionsQuery).mockReturnValue({ ...queryResult(submissions), isError: true, error: new Error('Service unavailable') } as UseQueryResult<Submission[], Error>)
    renderPage(<DashboardPage />)
    expect(screen.getByRole('alert')).toHaveTextContent('Service unavailable')
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument()
  })

  it('counts only active published forms on the dashboard', () => {
    vi.mocked(useFormsQuery).mockReturnValue(queryResult([
      { id: 'published', formId: 'published-form', formName: 'Published', description: '', version: 1, status: 'published', isActive: true, fields: [], createdAt: '', updatedAt: '' },
      { id: 'inactive', formId: 'inactive-form', formName: 'Inactive', description: '', version: 1, status: 'published', isActive: false, fields: [], createdAt: '', updatedAt: '' },
      { id: 'draft', formId: 'draft-form', formName: 'Draft', description: '', version: 1, status: 'draft', fields: [], createdAt: '', updatedAt: '' },
    ]))
    renderPage(<DashboardPage />)
    expect(screen.getByText('Published forms').previousElementSibling).toHaveTextContent('1')
    expect(screen.getByText('Drafts').previousElementSibling).toHaveTextContent('1')
  })

  it('blocks an input type whose code the API would reject', async () => {
    const save = mutationResult()
    const error = vi.spyOn(notificationService, 'error')
    vi.mocked(useSaveInputTypeMutation).mockReturnValue(save as never)
    const user = userEvent.setup()
    renderPage(<InputTypesPage />)
    await user.click(screen.getByRole('button', { name: 'Add input type' }))
    await user.type(screen.getByLabelText(/^Name/), 'Bad code')
    await user.type(screen.getByLabelText(/^Code/), '1-bad code')
    await user.click(screen.getByRole('button', { name: 'Save input type' }))
    expect(error).toHaveBeenLastCalledWith('Code must start with a letter and contain only letters, numbers, underscores, or hyphens')
    expect(save.mutateAsync).not.toHaveBeenCalled()
  })

  it('deactivates an input type and deletes one after confirmation', async () => {
    const setStatus = mutationResult()
    const remove = mutationResult()
    vi.mocked(useSetInputTypeStatusMutation).mockReturnValue(setStatus as never)
    vi.mocked(useDeleteInputTypeMutation).mockReturnValue(remove as never)
    const user = userEvent.setup()
    renderPage(<InputTypesPage />)
    await user.click(within(screen.getByRole('row', { name: /Text input/ })).getByRole('button', { name: 'Deactivate' }))
    expect(setStatus.mutate).toHaveBeenCalledWith({ item: inputTypes[0], status: 'inactive' })
    await user.click(within(screen.getByRole('row', { name: /Select input/ })).getByRole('button', { name: 'Delete' }))
    await user.click(within(screen.getByRole('dialog', { name: 'Delete input type' })).getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(remove.mutateAsync).toHaveBeenCalledWith('input_select'))
  })

  it('blocks a validation the API cannot store', async () => {
    const save = mutationResult()
    const error = vi.spyOn(notificationService, 'error')
    vi.mocked(useSaveValidationMutation).mockReturnValue(save as never)
    const user = userEvent.setup()
    renderPage(<ValidationsPage />)
    await user.click(screen.getByRole('button', { name: 'Add validation' }))
    await user.type(screen.getByLabelText(/^Name/), 'Custom rule')
    await user.type(screen.getByLabelText(/^Code/), 'custom_rule')
    await user.click(screen.getByRole('button', { name: 'Save validation' }))
    expect(error).toHaveBeenLastCalledWith(expect.stringContaining('Validation code must be one of'))
    await user.clear(screen.getByLabelText(/^Code/))
    await user.type(screen.getByLabelText(/^Code/), 'PHONE')
    await user.clear(screen.getByLabelText('Parameter schema (JSON)'))
    await user.type(screen.getByLabelText('Parameter schema (JSON)'), '{{bad')
    await user.click(screen.getByRole('button', { name: 'Save validation' }))
    expect(error).toHaveBeenLastCalledWith('Parameter schema must contain valid JSON')
    expect(save.mutateAsync).not.toHaveBeenCalled()
  })

  it('saves a supported validation and deletes one after confirmation', async () => {
    const save = mutationResult()
    const remove = mutationResult()
    const error = vi.spyOn(notificationService, 'error')
    vi.mocked(useSaveValidationMutation).mockReturnValue(save as never)
    vi.mocked(useDeleteValidationMutation).mockReturnValue(remove as never)
    const user = userEvent.setup()
    renderPage(<ValidationsPage />)
    await user.click(screen.getByRole('button', { name: 'Add validation' }))
    await user.type(screen.getByLabelText(/^Name/), 'Phone number')
    await user.type(screen.getByLabelText(/^Code/), 'phone')
    await user.selectOptions(screen.getByLabelText('Data type'), 'string')
    fireEvent.change(screen.getByLabelText('Parameter schema (JSON)'), { target: { value: '{}' } })
    await user.type(screen.getByLabelText('Default message'), 'Enter a phone number')
    await user.click(screen.getByRole('checkbox', { name: 'Text' }))
    await user.click(screen.getByRole('button', { name: 'Save validation' }))
    expect(error).not.toHaveBeenCalled()
    await waitFor(() => expect(save.mutateAsync).toHaveBeenCalledWith(expect.objectContaining({
      name: 'Phone number',
      code: 'phone',
      dataType: 'string',
      parameterSchema: '{}',
      defaultMessage: 'Enter a phone number',
      applicableInputTypes: ['text'],
    })))
    await user.click(within(screen.getByRole('row', { name: /Required/ })).getByRole('button', { name: 'Delete' }))
    await user.click(within(screen.getByRole('dialog', { name: 'Delete validation' })).getByRole('button', { name: 'Cancel' }))
    expect(remove.mutateAsync).not.toHaveBeenCalled()
    await user.click(within(screen.getByRole('row', { name: /Required/ })).getByRole('button', { name: 'Delete' }))
    await user.click(within(screen.getByRole('dialog', { name: 'Delete validation' })).getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(remove.mutateAsync).toHaveBeenCalledWith('validation_required'))
  })

  it('clears cascading configuration and inapplicable rules when the field type changes', async () => {
    const user = userEvent.setup()
    renderPage(<FormsPage />)
    await user.click(screen.getByRole('button', { name: 'Create form' }))
    await user.type(screen.getByLabelText('Form name'), 'Type Change')
    await user.type(screen.getByLabelText('Module URL'), '/admin/type-changes')
    await user.click(screen.getByRole('button', { name: 'Add field' }))
    await user.type(screen.getByLabelText('Field ID'), 'state_id')
    await user.type(screen.getByLabelText('Label'), 'State')
    await user.selectOptions(screen.getByLabelText('Input type'), 'select')
    await user.type(screen.getByLabelText('Options API URL'), '/states/active/list')
    await user.click(screen.getByRole('button', { name: 'Add field' }))
    await user.type(screen.getByLabelText('Field ID'), 'city_id')
    await user.type(screen.getByLabelText('Label'), 'City')
    await user.click(screen.getByRole('checkbox', { name: 'Required' }))
    await user.selectOptions(screen.getByLabelText('Input type'), 'cascading-select')
    await user.type(screen.getByLabelText('Options API URL'), '/cities/active/list')
    await user.selectOptions(screen.getByLabelText('Parent field'), 'state_id')
    await user.selectOptions(screen.getByLabelText('Input type'), 'text')
    const json = screen.getByRole('heading', { name: 'Generated JSON' }).nextElementSibling?.textContent ?? ''
    const cityJson = json.slice(json.indexOf('"fieldId": "city_id"'))
    expect(cityJson).not.toContain('optionsApiUrl')
    expect(cityJson).not.toContain('parentFieldId')
    expect(cityJson).not.toContain('"type": "required"')
    expect(cityJson).toContain('"type": "text"')
  })

  it('downloads published form JSON', async () => {
    vi.mocked(useFormsQuery).mockReturnValue(queryResult([{
      id: 'form-json', formId: 'contact-form', formName: 'Contact Form', description: '', version: 2,
      status: 'published', isActive: true, fields: [], createdAt: '', updatedAt: '',
    }]))
    const createObjectURL = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:form')
    const revokeObjectURL = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined)
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined)
    renderPage(<FormsPage />)
    await userEvent.click(screen.getByRole('button', { name: 'Download JSON' }))
    expect(createObjectURL).toHaveBeenCalled()
    expect(click).toHaveBeenCalled()
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:form')
  })

})
