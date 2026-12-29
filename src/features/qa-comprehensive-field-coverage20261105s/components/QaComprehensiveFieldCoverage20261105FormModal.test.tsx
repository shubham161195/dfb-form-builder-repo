import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { QaComprehensiveFieldCoverage20261105FormModal } from './QaComprehensiveFieldCoverage20261105FormModal'

// vi.mock factories are hoisted above imports, so any outer variable they reference must be
// prefixed with "mock" — that's the one exemption Vitest's hoisting makes for forward references.
const mockMutateAsync = vi.fn().mockResolvedValue(undefined)

vi.mock('@/features/qa-comprehensive-field-coverage20261105s/hooks', () => ({
  useCreateQaComprehensiveFieldCoverage20261105Mutation: () => ({ mutateAsync: mockMutateAsync, isPending: false }),
  useUpdateQaComprehensiveFieldCoverage20261105Mutation: () => ({ mutateAsync: mockMutateAsync, isPending: false }),
}))

// This module has no local opinion on the form's fields (they come from the API at runtime —
// see QaComprehensiveFieldCoverage20261105FormModal.tsx), so this only smoke-tests that the modal opens and the
// dynamic form loads, rather than asserting individual fields.
vi.mock('@/services/formService', () => ({
  fetchFormSchema: vi.fn().mockResolvedValue({ formId: 'qa-comprehensive-field-coverage-2026-11-05-form', fields: [] }),
}))

// DynamicFormContainer calls useQuery internally to fetch the form schema — needs a real
// QueryClient in scope; the mock above only covers what it fetches, not the query machinery.
const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

function renderModal() {
  return render(
    <QueryClientProvider client={queryClient}>
      <QaComprehensiveFieldCoverage20261105FormModal open onClose={vi.fn()} />
    </QueryClientProvider>,
  )
}

describe('QaComprehensiveFieldCoverage20261105FormModal', () => {
  it('opens and loads the dynamic form', async () => {
    renderModal()

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: /create qa comprehensive field coverage20261105/i })).toBeInTheDocument()
  })
})
