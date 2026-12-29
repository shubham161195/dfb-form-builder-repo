import { useMemo, useState } from 'react'
import type { SortingState } from '@tanstack/react-table'
import { Button } from '@/components/shared/Button'
import { Card } from '@/components/shared/Card'
import { PageHeader } from '@/components/shared/PageHeader'
import { Pagination } from '@/components/shared/Pagination'
import { SearchInput } from '@/components/shared/SearchInput'
import { DataTable } from '@/components/table'
import { DEFAULT_PAGE_SIZE } from '@/constants/constants'
import { createLoginHistoryColumns } from '@/features/login-histories/components/columns'
import {
  useExportLoginHistoriesExcel,
  useLoginHistoriesQuery,
} from '@/features/login-histories/hooks'
import type { LoginHistoriesListParams, LoginHistoriesSortField } from '@/features/login-histories/types'
import { useDebouncedValue } from '@/hooks'
import styles from './LoginHistoryListPage.module.css'

export default function LoginHistoryListPage() {
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const [sorting, setSorting] = useState<SortingState>([{ id: 'user_id', desc: false }])


  const params: LoginHistoriesListParams = {
    page,
    pageSize,
    search: debouncedSearch || undefined,
    sortBy: sorting[0]?.id as LoginHistoriesSortField | undefined,
    sortDirection: sorting[0]?.desc ? 'desc' : 'asc',
  }

  const loginHistoriesQuery = useLoginHistoriesQuery(params)
  const exportMutation = useExportLoginHistoriesExcel()

  const columns = useMemo(
    () =>
      createLoginHistoryColumns(),
    [],
  )

  function handleSearchChange(value: string) {
    setSearch(value)
    setPage(1)
  }

  return (
    <div>
      <PageHeader
        title="Login Histories"
        description="Manage login histories records."
      />

      <Card>
        <div className={styles.toolbar}>
          <SearchInput
            placeholder="Search login histories..."
            value={search}
            onChange={(event) => handleSearchChange(event.target.value)}
          />

          <Button
            variant="secondary"
            onClick={() => exportMutation.mutate(params)}
            loading={exportMutation.isPending}
          >
            Export
          </Button>
          <Button
            variant="secondary"
            onClick={() => loginHistoriesQuery.refetch()}
            loading={loginHistoriesQuery.isFetching && !loginHistoriesQuery.isLoading}
          >
            Refresh
          </Button>
        </div>

        <DataTable
          columns={columns}
          data={loginHistoriesQuery.data?.data ?? []}
          getRowId={(record) => record.id}
          sorting={sorting}
          onSortingChange={setSorting}
          isLoading={loginHistoriesQuery.isLoading}
          isError={loginHistoriesQuery.isError}
          errorMessage={loginHistoriesQuery.error instanceof Error ? loginHistoriesQuery.error.message : undefined}
          onRetry={() => loginHistoriesQuery.refetch()}
          emptyTitle="No login histories found"
          emptyDescription="Try adjusting your search or filters."
        />

        {loginHistoriesQuery.data ? (
          <Pagination
            page={page}
            pageSize={pageSize}
            totalItems={loginHistoriesQuery.data.total}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size)
              setPage(1)
            }}
          />
        ) : null}
      </Card>

    </div>
  )
}
