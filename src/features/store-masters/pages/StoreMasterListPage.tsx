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
import { STORE_MASTER_STATUS_OPTIONS } from '@/features/store-masters/constants'
import {
  useDeleteStoreMasterMutation,
  useDownloadStoreMastersImportTemplateMutation,
  useImportStoreMasterMutation,
  useExportStoreMastersExcel,
  useStoreMastersQuery,
} from '@/features/store-masters/hooks'
import type { StoreMaster, StoreMastersListParams, StoreMastersSortField } from '@/features/store-masters/types'
import { useDebouncedValue } from '@/hooks'
import styles from './StoreMasterListPage.module.css'

export default function StoreMasterListPage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search)
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const [sorting, setSorting] = useState<SortingState>([{ id: 'store_type', desc: false }])
  const [deleteTarget, setDeleteTarget] = useState<StoreMaster | null>(null)
  const [importOpen, setImportOpen] = useState(false)

  const canCreate = useRoutePermissionGuard(ROUTES.storeMasters, 'add')
  const canUpdate = useRoutePermissionGuard(ROUTES.storeMasters, 'edit')
  const canDelete = useRoutePermissionGuard(ROUTES.storeMasters, 'delete')
  const canImport = useRoutePermissionGuard(ROUTES.storeMasters, 'import')

  useEffect(() => {
    const pendingModuleName = sessionStorage.getItem('admin-form-builder:pending-frontend-module-navigation')
    if (pendingModuleName === "storeMaster") {
      sessionStorage.removeItem('admin-form-builder:pending-frontend-module-navigation')
    }
    const previousTitle = document.title
    document.title = "Store Master"
    let keywords = document.querySelector('meta[name="keywords"]')
    const createdKeywords = !keywords
    if (!keywords) {
      keywords = document.createElement('meta')
      keywords.setAttribute('name', 'keywords')
      document.head.appendChild(keywords)
    }
    const previousKeywords = keywords.getAttribute('content')
    keywords.setAttribute('content', "Store Master")
    let description = document.querySelector('meta[name="description"]')
    const createdDescription = !description
    if (!description) {
      description = document.createElement('meta')
      description.setAttribute('name', 'description')
      document.head.appendChild(description)
    }
    const previousDescription = description.getAttribute('content')
    description.setAttribute('content', "Manage Store Master records.")
    return () => {
      document.title = previousTitle
      if (createdKeywords) keywords?.remove()
      else if (previousKeywords != null) keywords?.setAttribute('content', previousKeywords)
      if (createdDescription) description?.remove()
      else if (previousDescription != null) description?.setAttribute('content', previousDescription)
    }
  }, [])

  const params: StoreMastersListParams = {
    page,
    pageSize,
    search: debouncedSearch || undefined,
    status: (status || undefined) as StoreMastersListParams['status'],
    sortBy: sorting[0]?.id as StoreMastersSortField | undefined,
    sortDirection: sorting[0]?.desc ? 'desc' : 'asc',
  }

  const storeMastersQuery = useStoreMastersQuery(params)
  const deleteMutation = useDeleteStoreMasterMutation()
  const downloadTemplateMutation = useDownloadStoreMastersImportTemplateMutation()
  const importMutation = useImportStoreMasterMutation()
  const exportMutation = useExportStoreMastersExcel()

  // Columns come from the same API-fetched form schema as the Add/Edit form (formId
  // "store-master-form") instead of a fixed set Hygen guessed at generation time — see
  // forms/useDynamicColumns.ts.
  const { columns, isLoading: columnsLoading } = useDynamicColumns<StoreMaster>({
    formId: 'store-master-form',
    onView: (record) => navigate(ROUTES.storeMasterDetail(record.id)),
    onEdit: (record) => navigate(ROUTES.storeMasterEdit(record.id)),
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
        title={"Store Master"}
        description={"Manage Store Master records."}
        actions={canCreate ? <Button onClick={() => navigate(ROUTES.storeMasterCreate)}>Add Store Master</Button> : null}
      />

      <Card>
        <div className={styles.toolbar}>
          <SearchInput
            placeholder="Search store masters..."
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
              {STORE_MASTER_STATUS_OPTIONS.map((option) => (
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
            onClick={() => storeMastersQuery.refetch()}
            loading={storeMastersQuery.isFetching && !storeMastersQuery.isLoading}
          >
            Refresh
          </Button>
        </div>

        <DataTable
          columns={columns}
          data={storeMastersQuery.data?.data ?? []}
          getRowId={(record) => record.id}
          sorting={sorting}
          onSortingChange={setSorting}
          isLoading={storeMastersQuery.isLoading || columnsLoading}
          isError={storeMastersQuery.isError}
          errorMessage={storeMastersQuery.error instanceof Error ? storeMastersQuery.error.message : undefined}
          onRetry={() => storeMastersQuery.refetch()}
          emptyTitle="No store masters found"
          emptyDescription="Try adjusting your search or filters."
        />

        {storeMastersQuery.data ? (
          <Pagination
            page={page}
            pageSize={pageSize}
            totalItems={storeMastersQuery.data.total}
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
        title="Delete store master"
        message={deleteTarget ? `Are you sure you want to delete ${deleteTarget.store_type}? This cannot be undone.` : undefined}
        destructive
        loading={deleteMutation.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      <ImportModal
        open={importOpen}
        moduleLabel="Store Masters"
        onClose={() => setImportOpen(false)}
        onDownloadTemplate={(format) => downloadTemplateMutation.mutateAsync(format)}
        downloadingTemplate={downloadTemplateMutation.isPending}
        onImport={(file) => importMutation.mutateAsync(file)}
        importing={importMutation.isPending}
      />

    </div>
  )
}
