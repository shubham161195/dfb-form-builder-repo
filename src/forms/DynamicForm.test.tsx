import { describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { DynamicForm } from './DynamicForm'
import type { DynamicFormSchema } from './dynamicFormTypes'

const mockFetchFieldOptions = vi.fn()

vi.mock('@/services/dynamicFieldOptionsService', () => ({
  fetchFieldOptions: (...args: unknown[]) => mockFetchFieldOptions(...args),
}))

function renderWithClient(ui: React.ReactElement) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>)
}

describe('DynamicForm — visibleWhen', () => {
  const schema: DynamicFormSchema = {
    formId: 'conditional-form',
    fields: [
      {
        name: 'category',
        label: 'Category',
        type: 'select',
        defaultValue: 'personal',
        options: [
          { label: 'Personal', value: 'personal' },
          { label: 'Business', value: 'business' },
        ],
      },
      {
        name: 'gstin',
        label: 'GSTIN',
        type: 'text',
        visibleWhen: { field: 'category', equals: 'business' },
        validations: { required: true, customErrorMessage: 'GSTIN is required' },
      },
    ],
  }

  it('hides a gated field until its driver value matches, and does not require it while hidden', async () => {
    const onSubmit = vi.fn()
    const user = userEvent.setup()
    render(<DynamicForm schema={schema} onSubmit={onSubmit} />)

    expect(screen.queryByLabelText(/^GSTIN/)).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /submit/i }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
    expect(onSubmit.mock.calls[0][0]).not.toHaveProperty('gstin')
  })

  it('reveals and enforces the gated field once its driver value matches', async () => {
    const onSubmit = vi.fn()
    const user = userEvent.setup()
    render(<DynamicForm schema={schema} onSubmit={onSubmit} />)

    await user.selectOptions(screen.getByLabelText('Category'), 'business')
    expect(screen.getByLabelText(/^GSTIN/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /submit/i }))
    await waitFor(() => expect(screen.getByText('GSTIN is required')).toBeInTheDocument())
    expect(onSubmit).not.toHaveBeenCalled()
  })
})

describe('DynamicForm — native HTML inputs', () => {
  it('renders additional catalog input types with their native control types', () => {
    render(
      <DynamicForm
        schema={{
          formId: 'native-inputs-form',
          fields: ['datetime-local', 'email', 'month', 'search', 'tel', 'url', 'week'].map((type) => ({
            name: type,
            label: type,
            type: type as 'datetime-local' | 'email' | 'month' | 'search' | 'tel' | 'url' | 'week',
          })),
        }}
      />,
    )

    for (const type of ['datetime-local', 'email', 'month', 'search', 'tel', 'url', 'week']) {
      expect(screen.getByLabelText(type)).toHaveAttribute('type', type)
    }
  })
})

// ***** Start Form Builder Testing *****
describe('DynamicForm — button input types', () => {
  it('renders action controls correctly and resets the form to its defaults', async () => {
    const user = userEvent.setup()
    render(
      <DynamicForm
        schema={{
          formId: 'action-inputs-form',
          fields: [
            { name: 'name', label: 'Name', type: 'text', defaultValue: 'Original' },
            { name: 'button_action', label: 'Button action', type: 'button' },
            { name: 'submit_action', label: 'Submit action', type: 'submit' },
            { name: 'reset_action', label: 'Reset action', type: 'reset' },
            { name: 'image_action', label: 'Image action', type: 'image', defaultValue: '/image-action.png' },
          ],
        }}
      />,
    )

    expect(screen.getByRole('button', { name: 'Button action' })).toHaveAttribute('type', 'button')
    expect(screen.getByRole('button', { name: 'Submit action' })).toHaveAttribute('type', 'submit')
    expect(screen.getByRole('button', { name: 'Reset action' })).toHaveAttribute('type', 'button')
    expect(screen.getByRole('button', { name: 'Image action' })).toHaveAttribute('type', 'image')

    await user.clear(screen.getByLabelText('Name'))
    await user.type(screen.getByLabelText('Name'), 'Changed')
    await user.click(screen.getByRole('button', { name: 'Reset action' }))

    expect(screen.getByLabelText('Name')).toHaveValue('Original')
  })
})
// **** End Form Builder Testing ****

describe('DynamicForm — persisted file values', () => {
  it('shows an existing image URL in the edit form and keeps it in the submitted payload', async () => {
    const imageUrl = '/uploads/profile-photo.png'
    const onSubmit = vi.fn()
    const user = userEvent.setup()
    const { container } = render(
      <DynamicForm
        schema={{
          formId: 'profile-form',
          fields: [{ name: 'profile_photo', label: 'Profile photo', type: 'file', validations: { type: 'image' } }],
        }}
        initialData={{ profile_photo: imageUrl }}
        onSubmit={onSubmit}
      />,
    )

    expect(container.querySelector('img')).toHaveAttribute('src', imageUrl)

    await user.click(screen.getByRole('button', { name: 'Submit' }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith(
      { profile_photo: imageUrl },
      expect.objectContaining({ formId: 'profile-form' }),
    ))
  })

  it('previews a stored image URL even when the API does not return an image MIME type', () => {
    const imageUrl = '/uploads/1429f3dd-516c-4bee-ad75-0f0b5e70d943'
    const { container } = render(
      <DynamicForm
        schema={{
          formId: 'profile-form',
          fields: [{ name: 'profile_photo', label: 'Profile photo', type: 'file', validations: { type: 'image' } }],
        }}
        initialData={{
          profile_photo: [{
            name: '1429f3dd-516c-4bee-ad75-0f0b5e70d943',
            type: 'application/octet-stream',
            url: imageUrl,
            status: 'success',
          }],
        }}
      />,
    )

    expect(container.querySelector('img')).toHaveAttribute('src', imageUrl)
    expect(screen.queryByText('FILE')).not.toBeInTheDocument()
  })
})

describe('DynamicForm — optionsSource', () => {
  const schema: DynamicFormSchema = {
    formId: 'location-form',
    fields: [
      {
        name: 'country',
        label: 'Country',
        type: 'select',
        defaultValue: '',
        options: [
          { label: 'Select a country', value: '' },
          { label: 'India', value: 'India' },
          { label: 'United States', value: 'United States' },
        ],
      },
      {
        name: 'state',
        label: 'State',
        type: 'select',
        optionsSource: { url: '/locations/states', dependsOn: 'country' },
      },
    ],
  }

  it('gates the dependent field until its driver has a value, then loads options for it', async () => {
    mockFetchFieldOptions.mockResolvedValue([{ label: 'Maharashtra', value: 'Maharashtra' }])
    const user = userEvent.setup()
    renderWithClient(<DynamicForm schema={schema} />)

    expect(screen.getByLabelText('State')).toBeDisabled()

    await user.selectOptions(screen.getByLabelText('Country'), 'India')

    await waitFor(() => expect(screen.getByLabelText('State')).not.toBeDisabled())
    expect(mockFetchFieldOptions).toHaveBeenCalledWith({ url: '/locations/states', dependsOn: 'country' }, 'India')
    expect(await screen.findByRole('option', { name: 'Maharashtra' })).toBeInTheDocument()
  })

  it('resets the dependent field selection when the driver value changes', async () => {
    mockFetchFieldOptions.mockImplementation((_source: unknown, dependsOnValue: string) =>
      Promise.resolve(
        dependsOnValue === 'India'
          ? [{ label: 'Maharashtra', value: 'Maharashtra' }]
          : [{ label: 'California', value: 'California' }],
      ),
    )
    const user = userEvent.setup()
    renderWithClient(<DynamicForm schema={schema} />)

    await user.selectOptions(screen.getByLabelText('Country'), 'India')
    await screen.findByRole('option', { name: 'Maharashtra' })
    await user.selectOptions(screen.getByLabelText('State'), 'Maharashtra')
    expect(screen.getByLabelText('State')).toHaveValue('Maharashtra')

    await user.selectOptions(screen.getByLabelText('Country'), 'United States')

    await waitFor(() => expect(screen.getByLabelText('State')).toHaveValue(''))
  })

  it('shows the edited record\'s existing value once options load, not blank', async () => {
    // Ungated field (no dependsOn) whose options resolve after the field has already registered
    // with react-hook-form — reproduces edit mode, where initialData sets the value before the
    // async optionsSource fetch completes.
    let resolveOptions!: (options: { label: string; value: string }[]) => void
    mockFetchFieldOptions.mockReturnValue(
      new Promise((resolve) => {
        resolveOptions = resolve
      }),
    )

    const editSchema: DynamicFormSchema = {
      formId: 'district-form',
      fields: [{ name: 'state_id', label: 'State', type: 'select', optionsSource: { url: '/states/active/list' } }],
    }

    renderWithClient(<DynamicForm schema={editSchema} initialData={{ state_id: '3' }} />)

    resolveOptions([
      { label: 'Bihar', value: '3' },
      { label: 'Madhya Pradesh', value: '2' },
    ])

    await waitFor(() => expect(screen.getByLabelText('State')).toHaveValue('3'))
  })

  it('preserves prefilled cascading values while dependent options load in edit mode', async () => {
    mockFetchFieldOptions.mockImplementation((source: { url: string }) =>
      Promise.resolve(source.url.includes('/districts/')
        ? [{ label: 'District 12', value: '12' }]
        : [{ label: 'City 12', value: '12' }]),
    )
    const editSchema: DynamicFormSchema = {
      formId: 'cascading-edit-form',
      fields: [
        {
          name: 'state_id',
          label: 'State',
          type: 'select',
          options: [{ label: 'State 1', value: '1' }],
        },
        {
          name: 'district_id',
          label: 'District',
          type: 'cascading_select',
          parentFieldId: 'state_id',
          optionsSource: { url: '/districts/active/list', dependsOn: 'state_id' },
        },
        {
          name: 'city_id',
          label: 'City',
          type: 'cascading_select',
          parentFieldId: 'district_id',
          optionsSource: { url: '/cities/active/list', dependsOn: 'district_id' },
        },
      ],
    }

    renderWithClient(
      <DynamicForm
        schema={editSchema}
        initialData={{ state_id: 1, district_id: 12, city_id: 12 }}
      />,
    )

    await waitFor(() => expect(screen.getByLabelText('District')).toHaveValue('12'))
    await waitFor(() => expect(screen.getByLabelText('City')).toHaveValue('12'))
  })
})

describe('DynamicForm — checkbox groups', () => {
  it('renders options as a required multi-value checkbox group', async () => {
    const onSubmit = vi.fn()
    const user = userEvent.setup()
    render(
      <DynamicForm
        schema={{
          formId: 'notification-form',
          fields: [
            {
              name: 'notification_channels',
              label: 'Notification channels',
              type: 'checkbox',
              options: [
                { label: 'Email', value: 'email' },
                { label: 'SMS', value: 'sms' },
              ],
              validations: { required: true },
            },
          ],
        }}
        onSubmit={onSubmit}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Submit' }))
    await waitFor(() => expect(screen.getByText('Notification channels is required')).toBeInTheDocument())
    expect(onSubmit).not.toHaveBeenCalled()

    await user.click(screen.getByRole('checkbox', { name: 'Email' }))
    await user.click(screen.getByRole('checkbox', { name: 'SMS' }))
    await user.click(screen.getByRole('button', { name: 'Submit' }))

    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith(
      { notification_channels: ['email', 'sms'] },
      expect.objectContaining({ formId: 'notification-form' }),
    ))
  })
})
