import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import StoreMasterListPage from './StoreMasterListPage'
import type { StoreMaster } from '@/features/store-masters/types'

// vi.mock factories are hoisted above imports, so any outer variable they reference must be
// prefixed with "mock" — that's the one exemption Vitest's hoisting makes for forward references.
const mockRecord: StoreMaster = {
  id: 'sto-1',
  store_type: "Test Store type",
  status: "active",
  created_at: '2025-01-01T00:00:00.000Z',
  updated_at: '2025-01-01T00:00:00.000Z',
}

vi.mock('@/auth/hooks', () => ({
  useRoutePermissionGuard: () => true,
}))

// FormModal (rendered by ListPage, always mounted even when closed) pulls in the create/update
// mutations too, so the mock hooks barrel below has to cover every hook it and ListPage use.
vi.mock('@/features/store-masters/hooks', () => ({
  useStoreMastersQuery: () => ({
    data: { data: [mockRecord], total: 1 },
    isLoading: false,
    isFetching: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
  }),
  useDeleteStoreMasterMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useCreateStoreMasterMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useUpdateStoreMasterMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useDownloadStoreMastersImportTemplateMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useImportStoreMasterMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useExportStoreMastersExcel: () => ({ mutate: vi.fn(), isPending: false }),
}))

// FormModal renders <DynamicFormContainer>, and the list page's columns come from the same
// fetched schema (see forms/useDynamicColumns.ts) — both need a real QueryClient in scope, and
// this mock feeds both. One field is enough to prove the schema drives the table's columns.
vi.mock('@/services/formService', () => ({
  fetchFormSchema: vi.fn().mockResolvedValue({
    formId: 'store-master-form',
    fields: [{ name: 'store_type', label: "Store type", type: 'text' }],
  }),
}))

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

function renderPage() {
  return render(
    <MemoryRouter>
      <QueryClientProvider client={queryClient}>
        <StoreMasterListPage />
      </QueryClientProvider>
    </MemoryRouter>,
  )
}

describe('StoreMasterListPage', () => {
  it('renders the seeded record', async () => {
    renderPage()

    expect(screen.getByText("Store Master")).toBeInTheDocument()
    // findByText (not getByText): the column itself comes from an async, if mocked, schema fetch (see forms/useDynamicColumns.ts).
    expect(await screen.findByText(String("Test Store type"))).toBeInTheDocument()
  })

  it('opens the create modal when "Add Store Master" is clicked', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(screen.getByRole('button', { name: /add store master/i }))

    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })
})
