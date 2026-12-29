import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { SortingState } from '@tanstack/react-table'
import { useRoutePermissionGuard } from '@/auth/hooks'
import { Button } from '@/components/shared/Button'
import { Card } from '@/components/shared/Card'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { ImportModal } from '@/components/shared/ImportModal'
import { PageHeader } from '@/components/shared/PageHeader'
import { Pagination } from '@/components/shared/Pagination'
import { SearchInput } from '@/components/shared/SearchInput'
import { Select } from '@/components/shared/Select'
import { DataTable } from '@/components/table'
import { DEFAULT_PAGE_SIZE } from '@/constants/constants'
import { ROUTES } from '@/constants/routes'
import { useDynamicColumns } from '@/forms'
import { DEMO_FORM_TESTING_STATUS_OPTIONS } from '@/features/demo-form-testings/constants'
import {
  useDeleteDemoFormTestingMutation,
  useDownloadDemoFormTestingsImportTemplateMutation,
  useImportDemoFormTestingMutation,
  useExportDemoFormTestingsExcel,
  useDemoFormTestingsQuery,
} from '@/features/demo-form-testings/hooks'
import type { DemoFormTesting, DemoFormTestingsListParams, DemoFormTestingsSortField } from '@/features/demo-form-testings/types'
import { useDebouncedValue } from '@/hooks'
import styles from './DemoFormTestingListPage.module.css'

export default function DemoFormTestingListPage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search)
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const [sorting, setSorting] = useState<SortingState>([{ id: 'name', desc: false }])
  const [deleteTarget, setDeleteTarget] = useState<DemoFormTesting | null>(null)
  const [importOpen, setImportOpen] = useState(false)

  const canCreate = useRoutePermissionGuard(ROUTES.demoFormTestings, 'add')
  const canUpdate = useRoutePermissionGuard(ROUTES.demoFormTestings, 'edit')
  const canDelete = useRoutePermissionGuard(ROUTES.demoFormTestings, 'delete')
  const canImport = useRoutePermissionGuard(ROUTES.demoFormTestings, 'import')

  useEffect(() => {
    const pendingModuleName = sessionStorage.getItem('admin-form-builder:pending-frontend-module-navigation')
    if (pendingModuleName === "demoFormTesting") {
      sessionStorage.removeItem('admin-form-builder:pending-frontend-module-navigation')
    }
    const previousTitle = document.title
    document.title = "Demo Form Testing"
    let keywords = document.querySelector('meta[name="keywords"]')
    const createdKeywords = !keywords
    if (!keywords) {
      keywords = document.createElement('meta')
      keywords.setAttribute('name', 'keywords')
      document.head.appendChild(keywords)
    }
    const previousKeywords = keywords.getAttribute('content')
    keywords.setAttribute('content', "Demo Form Testing")
    let description = document.querySelector('meta[name="description"]')
    const createdDescription = !description
    if (!description) {
      description = document.createElement('meta')
      description.setAttribute('name', 'description')
      document.head.appendChild(description)
    }
    const previousDescription = description.getAttribute('content')
    description.setAttribute('content', "Manage Demo Form Testing records.")
    return () => {
      document.title = previousTitle
      if (createdKeywords) keywords?.remove()
      else if (previousKeywords != null) keywords?.setAttribute('content', previousKeywords)
      if (createdDescription) description?.remove()
      else if (previousDescription != null) description?.setAttribute('content', previousDescription)
    }
  }, [])

  const params: DemoFormTestingsListParams = {
    page,
    pageSize,
    search: debouncedSearch || undefined,
    status: (status || undefined) as DemoFormTestingsListParams['status'],
    sortBy: sorting[0]?.id as DemoFormTestingsSortField | undefined,
    sortDirection: sorting[0]?.desc ? 'desc' : 'asc',
  }

  const demoFormTestingsQuery = useDemoFormTestingsQuery(params)
  const deleteMutation = useDeleteDemoFormTestingMutation()
  const downloadTemplateMutation = useDownloadDemoFormTestingsImportTemplateMutation()
  const importMutation = useImportDemoFormTestingMutation()
  const exportMutation = useExportDemoFormTestingsExcel()

  // Columns come from the same API-fetched form schema as the Add/Edit form (formId
  // "demo-form-testing-form") instead of a fixed set Hygen guessed at generation time — see
  // forms/useDynamicColumns.ts.
  const { columns, isLoading: columnsLoading } = useDynamicColumns<DemoFormTesting>({
    formId: 'demo-form-testing-form',
    onView: (record) => navigate(ROUTES.demoFormTestingDetail(record.id)),
    onEdit: (record) => navigate(ROUTES.demoFormTestingEdit(record.id)),
    onDelete: (record) => setDeleteTarget(record),
    canUpdate,
    canDelete,
  })

  function handleSearchChange(value: string) {
    setSearch(value)
    setPage(1)
  }

  function handleStatusChange(value: string) {
    setStatus(value)
    setPage(1)
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) {
      return
    }
    await deleteMutation.mutateAsync(deleteTarget.id)
    setDeleteTarget(null)
  }

  return (
    <div>
      <PageHeader
        title={"Demo Form Testing"}
        description={"Manage Demo Form Testing records."}
        actions={canCreate ? <Button onClick={() => navigate(ROUTES.demoFormTestingCreate)}>Add Demo Form Testing</Button> : null}
      />

      <Card>
        <div className={styles.toolbar}>
          <SearchInput
            placeholder="Search demo form testings..."
            value={search}
            onChange={(event) => handleSearchChange(event.target.value)}
          />

          <div className={styles.filterItem}>
            <Select
              value={status}
              onChange={(event) => handleStatusChange(event.target.value)}
              aria-label="Filter by Status"
            >
              <option value="">All Status</option>
              {DEMO_FORM_TESTING_STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </div>

          <Button
            variant="secondary"
            onClick={() => exportMutation.mutate(params)}
            loading={exportMutation.isPending}
          >
            Export
          </Button>
          {canImport ? (
            <Button variant="secondary" onClick={() => setImportOpen(true)}>
              Import
            </Button>
          ) : null}
          <Button
            variant="secondary"
            onClick={() => demoFormTestingsQuery.refetch()}
            loading={demoFormTestingsQuery.isFetching && !demoFormTestingsQuery.isLoading}
          >
            Refresh
          </Button>
        </div>

        <DataTable
          columns={columns}
          data={demoFormTestingsQuery.data?.data ?? []}
          getRowId={(record) => record.id}
          sorting={sorting}
          onSortingChange={setSorting}
          isLoading={demoFormTestingsQuery.isLoading || columnsLoading}
          isError={demoFormTestingsQuery.isError}
          errorMessage={demoFormTestingsQuery.error instanceof Error ? demoFormTestingsQuery.error.message : undefined}
          onRetry={() => demoFormTestingsQuery.refetch()}
          emptyTitle="No demo form testings found"
          emptyDescription="Try adjusting your search or filters."
        />

        {demoFormTestingsQuery.data ? (
          <Pagination
            page={page}
            pageSize={pageSize}
            totalItems={demoFormTestingsQuery.data.total}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size)
              setPage(1)
            }}
          />
        ) : null}
      </Card>


      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete demo form testing"
        message={deleteTarget ? `Are you sure you want to delete ${deleteTarget.name}? This cannot be undone.` : undefined}
        destructive
        loading={deleteMutation.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      <ImportModal
        open={importOpen}
        moduleLabel="Demo Form Testings"
        onClose={() => setImportOpen(false)}
        onDownloadTemplate={(format) => downloadTemplateMutation.mutateAsync(format)}
        downloadingTemplate={downloadTemplateMutation.isPending}
        onImport={(file) => importMutation.mutateAsync(file)}
        importing={importMutation.isPending}
      />

    </div>
  )
}
