import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import CentralVendorListPage from './CentralVendorListPage'
import type { CentralVendor } from '@/features/central-vendors/types'

// vi.mock factories are hoisted above imports, so any outer variable they reference must be
// prefixed with "mock" — that's the one exemption Vitest's hoisting makes for forward references.
const mockRecord: CentralVendor = {
  id: 'cen-1',
  vendor_name: "Test Vendor name",
  status: "active",
  created_at: '2025-01-01T00:00:00.000Z',
  updated_at: '2025-01-01T00:00:00.000Z',
}

vi.mock('@/auth/hooks', () => ({
  useRoutePermissionGuard: () => true,
}))

// FormModal (rendered by ListPage, always mounted even when closed) pulls in the create/update
// mutations too, so the mock hooks barrel below has to cover every hook it and ListPage use.
vi.mock('@/features/central-vendors/hooks', () => ({
  useCentralVendorsQuery: () => ({
    data: { data: [mockRecord], total: 1 },
    isLoading: false,
    isFetching: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
  }),
  useDeleteCentralVendorMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useCreateCentralVendorMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useUpdateCentralVendorMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useDownloadCentralVendorsImportTemplateMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useImportCentralVendorMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useExportCentralVendorsExcel: () => ({ mutate: vi.fn(), isPending: false }),
}))

// FormModal renders <DynamicFormContainer>, and the list page's columns come from the same
// fetched schema (see forms/useDynamicColumns.ts) — both need a real QueryClient in scope, and
// this mock feeds both. One field is enough to prove the schema drives the table's columns.
vi.mock('@/services/formService', () => ({
  fetchFormSchema: vi.fn().mockResolvedValue({
    formId: 'central-vendor-form',
    fields: [{ name: 'vendor_name', label: "Vendor name", type: 'text' }],
  }),
}))

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

function renderPage() {
  return render(
    <MemoryRouter>
      <QueryClientProvider client={queryClient}>
        <CentralVendorListPage />
      </QueryClientProvider>
    </MemoryRouter>,
  )
}

describe('CentralVendorListPage', () => {
  it('renders the seeded record', async () => {
    renderPage()

    expect(screen.getByText("Vendor and Supplier")).toBeInTheDocument()
    // findByText (not getByText): the column itself comes from an async, if mocked, schema fetch (see forms/useDynamicColumns.ts).
    expect(await screen.findByText(String("Test Vendor name"))).toBeInTheDocument()
  })

  it('opens the create modal when "Add Central Vendor" is clicked', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(screen.getByRole('button', { name: /add central vendor/i }))

    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })
})
