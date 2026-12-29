import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import QaComprehensiveFieldCoverage20261105ListPage from './QaComprehensiveFieldCoverage20261105ListPage'
import type { QaComprehensiveFieldCoverage20261105 } from '@/features/qa-comprehensive-field-coverage20261105s/types'

// vi.mock factories are hoisted above imports, so any outer variable they reference must be
// prefixed with "mock" — that's the one exemption Vitest's hoisting makes for forward references.
const mockRecord: QaComprehensiveFieldCoverage20261105 = {
  id: 'qaC-1',
  state: "Test State",
  status: "active",
  created_at: '2025-01-01T00:00:00.000Z',
  updated_at: '2025-01-01T00:00:00.000Z',
}

vi.mock('@/auth/hooks', () => ({
  useRoutePermissionGuard: () => true,
}))

// FormModal (rendered by ListPage, always mounted even when closed) pulls in the create/update
// mutations too, so the mock hooks barrel below has to cover every hook it and ListPage use.
vi.mock('@/features/qa-comprehensive-field-coverage20261105s/hooks', () => ({
  useQaComprehensiveFieldCoverage20261105sQuery: () => ({
    data: { data: [mockRecord], total: 1 },
    isLoading: false,
    isFetching: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
  }),
  useDeleteQaComprehensiveFieldCoverage20261105Mutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useCreateQaComprehensiveFieldCoverage20261105Mutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useUpdateQaComprehensiveFieldCoverage20261105Mutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useDownloadQaComprehensiveFieldCoverage20261105sImportTemplateMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useImportQaComprehensiveFieldCoverage20261105Mutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useExportQaComprehensiveFieldCoverage20261105sExcel: () => ({ mutate: vi.fn(), isPending: false }),
}))

// FormModal renders <DynamicFormContainer>, and the list page's columns come from the same
// fetched schema (see forms/useDynamicColumns.ts) — both need a real QueryClient in scope, and
// this mock feeds both. One field is enough to prove the schema drives the table's columns.
vi.mock('@/services/formService', () => ({
  fetchFormSchema: vi.fn().mockResolvedValue({
    formId: 'qa-comprehensive-field-coverage-2026-11-05-form',
    fields: [{ name: 'state', label: "State", type: 'text' }],
  }),
}))

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

function renderPage() {
  return render(
    <MemoryRouter>
      <QueryClientProvider client={queryClient}>
        <QaComprehensiveFieldCoverage20261105ListPage />
      </QueryClientProvider>
    </MemoryRouter>,
  )
}

describe('QaComprehensiveFieldCoverage20261105ListPage', () => {
  it('renders the seeded record', async () => {
    renderPage()

    expect(screen.getByText("QA Comprehensive Field Coverage 2026-11-05")).toBeInTheDocument()
    // findByText (not getByText): the column itself comes from an async, if mocked, schema fetch (see forms/useDynamicColumns.ts).
    expect(await screen.findByText(String("Test State"))).toBeInTheDocument()
  })

  it('opens the create modal when "Add Qa Comprehensive Field Coverage20261105" is clicked', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(screen.getByRole('button', { name: /add qa comprehensive field coverage20261105/i }))

    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })
})
