import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import PublishedFormPage from './PublishedFormPage'

const publishedForm = {
  name: 'Contact request',
  version: 3,
  status: 'published',
  fields: [
    { fieldId: 'email', type: 'email', label: 'Email address', required: true, validations: ['required', 'email'] },
    { fieldId: 'topic', type: 'select', label: 'Topic', options: ['Support', { label: 'Sales', value: 'sales' }] },
  ],
}

function renderForm() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return render(<QueryClientProvider client={client}><MemoryRouter initialEntries={['/forms/contact']}><Routes><Route path="/forms/:formId" element={<PublishedFormPage />} /></Routes></MemoryRouter></QueryClientProvider>)
}

function apiResponse(data: unknown, init?: { success?: boolean; message?: string }, status = 200) {
  return new Response(JSON.stringify({ success: init?.success ?? true, message: init?.message ?? 'ok', data }), { status, headers: { 'Content-Type': 'application/json' } })
}

describe('PublishedFormPage', () => {
  beforeEach(() => vi.restoreAllMocks())

  it('shows loading while the form configuration is being fetched', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(() => new Promise(() => undefined))
    renderForm()
    expect(screen.getByText('Loading form…')).toBeInTheDocument()
  })

  it('renders configured fields and client validation errors', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(apiResponse(publishedForm))
    renderForm()
    expect(await screen.findByRole('heading', { name: 'Contact request' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Submit response' }))
    expect(await screen.findByText('Email address is required.')).toBeInTheDocument()
  })

  it('shows API loading failure and allows retry', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(apiResponse(null, { success: false, message: 'Unknown form' }, 404)).mockResolvedValueOnce(apiResponse(publishedForm))
    renderForm()
    expect(await screen.findByText('Unknown form')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('heading', { name: 'Contact request' })).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('submits fieldId-keyed data and shows confirmation', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(apiResponse(publishedForm)).mockResolvedValueOnce(apiResponse({ id: 'submission_1' }))
    renderForm()
    fireEvent.change(await screen.findByLabelText('Email address *'), { target: { value: 'person@example.com' } })
    fireEvent.change(screen.getByLabelText('Topic'), { target: { value: 'sales' } })
    fireEvent.click(screen.getByRole('button', { name: 'Submit response' }))
    expect(await screen.findByRole('heading', { name: 'Submission received' })).toBeInTheDocument()
    const [url, request] = fetchMock.mock.calls[1]
    expect(String(url)).toContain('/forms/contact/submissions')
    expect(JSON.parse(String(request?.body))).toEqual({ data: { email: 'person@example.com', topic: 'sales' } })
    expect(new Headers(request?.headers).has('X-API-Key')).toBe(false)
  })

  it('shows phone and integer errors before calling the API', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(apiResponse({
      ...publishedForm,
      fields: [
        { fieldId: 'phone', type: 'tel', label: 'Phone', validations: [{ code: 'phone' }] },
        { fieldId: 'qty', type: 'number', label: 'Quantity', validations: [{ code: 'integer' }] },
      ],
    }))
    renderForm()
    fireEvent.change(await screen.findByLabelText('Phone'), { target: { value: '12345' } })
    fireEvent.change(screen.getByLabelText('Quantity'), { target: { value: '1.5' } })
    fireEvent.click(screen.getByRole('button', { name: 'Submit response' }))
    expect(await screen.findByText('Enter a 10-digit phone number for Phone.')).toBeInTheDocument()
    expect(screen.getByText('Quantity must be a whole number.')).toBeInTheDocument()
    expect(globalThis.fetch).toHaveBeenCalledTimes(1)
  })

  it('renders multiselect and multi-image controls beside an existing text field', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(apiResponse({
      ...publishedForm,
      fields: [
        { fieldId: 'name', type: 'text', label: 'Name' },
        { fieldId: 'tags', type: 'multiselect', label: 'Tags', options: ['Red', 'Blue'] },
        { fieldId: 'photos', type: 'multi-image', label: 'Photos' },
      ],
    }))
    renderForm()

    expect(await screen.findByLabelText('Name')).toHaveAttribute('type', 'text')
    const tags = screen.getByLabelText('Tags')
    expect(tags).toHaveAttribute('multiple')
    expect(Array.from((tags as HTMLSelectElement).options).map((option) => option.value)).toEqual(['Red', 'Blue'])
    expect(screen.getByLabelText('Photos')).toHaveAttribute('type', 'file')
  })

  it('shows server field validation errors', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(apiResponse(publishedForm)).mockResolvedValueOnce(new Response(JSON.stringify({ success: false, message: 'Please correct the highlighted fields.', errors: { email: 'Email is already registered.' }, data: null }), { status: 422, headers: { 'Content-Type': 'application/json' } }))
    renderForm()
    fireEvent.change(await screen.findByLabelText('Email address *'), { target: { value: 'person@example.com' } })
    fireEvent.click(screen.getByRole('button', { name: 'Submit response' }))
    await waitFor(() => expect(screen.getByText('Email is already registered.')).toBeInTheDocument())
  })
})