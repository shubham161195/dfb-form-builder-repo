import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import LoginHistoryListPage from './LoginHistoryListPage'
import type { LoginHistory } from '@/features/login-histories/types'

// vi.mock factories are hoisted above imports, so any outer variable they reference must be
// prefixed with "mock" — that's the one exemption Vitest's hoisting makes for forward references.
const mockRecord: LoginHistory = {
  id: 'log-1',
  user_id: "Test User id",
  status: "Test Status",
  from: "Test From",
  to: "Test To",
  created_at: '2025-01-01T00:00:00.000Z',
  updated_at: '2025-01-01T00:00:00.000Z',
}

vi.mock('@/auth/hooks', () => ({
  useRoutePermissionGuard: () => true,
}))

// FormModal (rendered by ListPage, always mounted even when closed) pulls in the create/update
// mutations too, so the mock hooks barrel below has to cover every hook it and ListPage use.
vi.mock('@/features/login-histories/hooks', () => ({
  useLoginHistoriesQuery: () => ({
    data: { data: [mockRecord], total: 1 },
    isLoading: false,
    isFetching: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
  }),
  useExportLoginHistoriesExcel: () => ({ mutate: vi.fn(), isPending: false }),
}))


function renderPage() {
  return render(
    <MemoryRouter>
      <LoginHistoryListPage />
    </MemoryRouter>,
  )
}

describe('LoginHistoryListPage', () => {
  it('renders the seeded record', async () => {
    renderPage()

    expect(screen.getByText('Login Histories')).toBeInTheDocument()
    // findByText (not getByText): kept async here too so this assertion behaves the same regardless of form mode.
    expect(await screen.findByText(String("Test User id"))).toBeInTheDocument()
  })

})
