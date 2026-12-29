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
import { QA_COMPREHENSIVE_FIELD_COVERAGE20261105_STATUS_OPTIONS } from '@/features/qa-comprehensive-field-coverage20261105s/constants'
import {
  useDeleteQaComprehensiveFieldCoverage20261105Mutation,
  useDownloadQaComprehensiveFieldCoverage20261105sImportTemplateMutation,
  useImportQaComprehensiveFieldCoverage20261105Mutation,
  useExportQaComprehensiveFieldCoverage20261105sExcel,
  useQaComprehensiveFieldCoverage20261105sQuery,
} from '@/features/qa-comprehensive-field-coverage20261105s/hooks'
import type { QaComprehensiveFieldCoverage20261105, QaComprehensiveFieldCoverage20261105sListParams, QaComprehensiveFieldCoverage20261105sSortField } from '@/features/qa-comprehensive-field-coverage20261105s/types'
import { useDebouncedValue } from '@/hooks'
import styles from './QaComprehensiveFieldCoverage20261105ListPage.module.css'

export default function QaComprehensiveFieldCoverage20261105ListPage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search)
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const [sorting, setSorting] = useState<SortingState>([{ id: 'state', desc: false }])
  const [deleteTarget, setDeleteTarget] = useState<QaComprehensiveFieldCoverage20261105 | null>(null)
  const [importOpen, setImportOpen] = useState(false)

  const canCreate = useRoutePermissionGuard(ROUTES.qaComprehensiveFieldCoverage20261105s, 'add')
  const canUpdate = useRoutePermissionGuard(ROUTES.qaComprehensiveFieldCoverage20261105s, 'edit')
  const canDelete = useRoutePermissionGuard(ROUTES.qaComprehensiveFieldCoverage20261105s, 'delete')
  const canImport = useRoutePermissionGuard(ROUTES.qaComprehensiveFieldCoverage20261105s, 'import')

  useEffect(() => {
    const pendingModuleName = sessionStorage.getItem('admin-form-builder:pending-frontend-module-navigation')
    if (pendingModuleName === "qaComprehensiveFieldCoverage20261105") {
      sessionStorage.removeItem('admin-form-builder:pending-frontend-module-navigation')
    }
    const previousTitle = document.title
    document.title = "QA Comprehensive Field Coverage 2026-11-05"
    let keywords = document.querySelector('meta[name="keywords"]')
    const createdKeywords = !keywords
    if (!keywords) {
      keywords = document.createElement('meta')
      keywords.setAttribute('name', 'keywords')
      document.head.appendChild(keywords)
    }
    const previousKeywords = keywords.getAttribute('content')
    keywords.setAttribute('content', "QA Comprehensive Field Coverage 2026-11-05")
    let description = document.querySelector('meta[name="description"]')
    const createdDescription = !description
    if (!description) {
      description = document.createElement('meta')
      description.setAttribute('name', 'description')
      document.head.appendChild(description)
    }
    const previousDescription = description.getAttribute('content')
    description.setAttribute('content', "Manage QA Comprehensive Field Coverage 2026-11-05 records.")
    return () => {
      document.title = previousTitle
      if (createdKeywords) keywords?.remove()
      else if (previousKeywords != null) keywords?.setAttribute('content', previousKeywords)
      if (createdDescription) description?.remove()
      else if (previousDescription != null) description?.setAttribute('content', previousDescription)
    }
  }, [])

  const params: QaComprehensiveFieldCoverage20261105sListParams = {
    page,
    pageSize,
    search: debouncedSearch || undefined,
    status: (status || undefined) as QaComprehensiveFieldCoverage20261105sListParams['status'],
    sortBy: sorting[0]?.id as QaComprehensiveFieldCoverage20261105sSortField | undefined,
    sortDirection: sorting[0]?.desc ? 'desc' : 'asc',
  }

  const qaComprehensiveFieldCoverage20261105sQuery = useQaComprehensiveFieldCoverage20261105sQuery(params)
  const deleteMutation = useDeleteQaComprehensiveFieldCoverage20261105Mutation()
  const downloadTemplateMutation = useDownloadQaComprehensiveFieldCoverage20261105sImportTemplateMutation()
  const importMutation = useImportQaComprehensiveFieldCoverage20261105Mutation()
  const exportMutation = useExportQaComprehensiveFieldCoverage20261105sExcel()

  // Columns come from the same API-fetched form schema as the Add/Edit form (formId
  // "qa-comprehensive-field-coverage-2026-11-05-form") instead of a fixed set Hygen guessed at generation time — see
  // forms/useDynamicColumns.ts.
  const { columns, isLoading: columnsLoading } = useDynamicColumns<QaComprehensiveFieldCoverage20261105>({
    formId: 'qa-comprehensive-field-coverage-2026-11-05-form',
    onView: (record) => navigate(ROUTES.qaComprehensiveFieldCoverage20261105Detail(record.id)),
    onEdit: (record) => navigate(ROUTES.qaComprehensiveFieldCoverage20261105Edit(record.id)),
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
        title={"QA Comprehensive Field Coverage 2026-11-05"}
        description={"Manage QA Comprehensive Field Coverage 2026-11-05 records."}
        actions={canCreate ? <Button onClick={() => navigate(ROUTES.qaComprehensiveFieldCoverage20261105Create)}>Add Qa Comprehensive Field Coverage20261105</Button> : null}
      />

      <Card>
        <div className={styles.toolbar}>
          <SearchInput
            placeholder="Search qa comprehensive field coverage20261105s..."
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
              {QA_COMPREHENSIVE_FIELD_COVERAGE20261105_STATUS_OPTIONS.map((option) => (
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
            onClick={() => qaComprehensiveFieldCoverage20261105sQuery.refetch()}
            loading={qaComprehensiveFieldCoverage20261105sQuery.isFetching && !qaComprehensiveFieldCoverage20261105sQuery.isLoading}
          >
            Refresh
          </Button>
        </div>

        <DataTable
          columns={columns}
          data={qaComprehensiveFieldCoverage20261105sQuery.data?.data ?? []}
          getRowId={(record) => record.id}
          sorting={sorting}
          onSortingChange={setSorting}
          isLoading={qaComprehensiveFieldCoverage20261105sQuery.isLoading || columnsLoading}
          isError={qaComprehensiveFieldCoverage20261105sQuery.isError}
          errorMessage={qaComprehensiveFieldCoverage20261105sQuery.error instanceof Error ? qaComprehensiveFieldCoverage20261105sQuery.error.message : undefined}
          onRetry={() => qaComprehensiveFieldCoverage20261105sQuery.refetch()}
          emptyTitle="No qa comprehensive field coverage20261105s found"
          emptyDescription="Try adjusting your search or filters."
        />

        {qaComprehensiveFieldCoverage20261105sQuery.data ? (
          <Pagination
            page={page}
            pageSize={pageSize}
            totalItems={qaComprehensiveFieldCoverage20261105sQuery.data.total}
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
        title="Delete qa comprehensive field coverage20261105"
        message={deleteTarget ? `Are you sure you want to delete ${deleteTarget.state}? This cannot be undone.` : undefined}
        destructive
        loading={deleteMutation.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      <ImportModal
        open={importOpen}
        moduleLabel="Qa Comprehensive Field Coverage20261105s"
        onClose={() => setImportOpen(false)}
        onDownloadTemplate={(format) => downloadTemplateMutation.mutateAsync(format)}
        downloadingTemplate={downloadTemplateMutation.isPending}
        onImport={(file) => importMutation.mutateAsync(file)}
        importing={importMutation.isPending}
      />

    </div>
  )
}
