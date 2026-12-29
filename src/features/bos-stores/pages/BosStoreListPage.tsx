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
import { BOS_STORE_STATUS_OPTIONS } from '@/features/bos-stores/constants'
import {
  useDeleteBosStoreMutation,
  useDownloadBosStoresImportTemplateMutation,
  useImportBosStoreMutation,
  useExportBosStoresExcel,
  useBosStoresQuery,
} from '@/features/bos-stores/hooks'
import type { BosStore, BosStoresListParams, BosStoresSortField } from '@/features/bos-stores/types'
import { useDebouncedValue } from '@/hooks'
import styles from './BosStoreListPage.module.css'

export default function BosStoreListPage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search)
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const [sorting, setSorting] = useState<SortingState>([{ id: 'store_name', desc: false }])
  const [deleteTarget, setDeleteTarget] = useState<BosStore | null>(null)
  const [importOpen, setImportOpen] = useState(false)

  const canCreate = useRoutePermissionGuard(ROUTES.bosStores, 'add')
  const canUpdate = useRoutePermissionGuard(ROUTES.bosStores, 'edit')
  const canDelete = useRoutePermissionGuard(ROUTES.bosStores, 'delete')
  const canImport = useRoutePermissionGuard(ROUTES.bosStores, 'import')

  useEffect(() => {
    const pendingModuleName = sessionStorage.getItem('admin-form-builder:pending-frontend-module-navigation')
    if (pendingModuleName === "bosStore") {
      sessionStorage.removeItem('admin-form-builder:pending-frontend-module-navigation')
    }
    const previousTitle = document.title
    document.title = "Stores"
    let keywords = document.querySelector('meta[name="keywords"]')
    const createdKeywords = !keywords
    if (!keywords) {
      keywords = document.createElement('meta')
      keywords.setAttribute('name', 'keywords')
      document.head.appendChild(keywords)
    }
    const previousKeywords = keywords.getAttribute('content')
    keywords.setAttribute('content', "Stores")
    let description = document.querySelector('meta[name="description"]')
    const createdDescription = !description
    if (!description) {
      description = document.createElement('meta')
      description.setAttribute('name', 'description')
      document.head.appendChild(description)
    }
    const previousDescription = description.getAttribute('content')
    description.setAttribute('content', "Manage Stores records.")
    return () => {
      document.title = previousTitle
      if (createdKeywords) keywords?.remove()
      else if (previousKeywords != null) keywords?.setAttribute('content', previousKeywords)
      if (createdDescription) description?.remove()
      else if (previousDescription != null) description?.setAttribute('content', previousDescription)
    }
  }, [])

  const params: BosStoresListParams = {
    page,
    pageSize,
    search: debouncedSearch || undefined,
    status: (status || undefined) as BosStoresListParams['status'],
    sortBy: sorting[0]?.id as BosStoresSortField | undefined,
    sortDirection: sorting[0]?.desc ? 'desc' : 'asc',
  }

  const bosStoresQuery = useBosStoresQuery(params)
  const deleteMutation = useDeleteBosStoreMutation()
  const downloadTemplateMutation = useDownloadBosStoresImportTemplateMutation()
  const importMutation = useImportBosStoreMutation()
  const exportMutation = useExportBosStoresExcel()

  // Columns come from the same API-fetched form schema as the Add/Edit form (formId
  // "bos-store-form") instead of a fixed set Hygen guessed at generation time — see
  // forms/useDynamicColumns.ts.
  const { columns, isLoading: columnsLoading } = useDynamicColumns<BosStore>({
    formId: 'bos-store-form',
    onView: (record) => navigate(ROUTES.bosStoreDetail(record.id)),
    onEdit: (record) => navigate(ROUTES.bosStoreEdit(record.id)),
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
        title={"Stores"}
        description={"Manage Stores records."}
        actions={canCreate ? <Button onClick={() => navigate(ROUTES.bosStoreCreate)}>Add Bos Store</Button> : null}
      />

      <Card>
        <div className={styles.toolbar}>
          <SearchInput
            placeholder="Search bos stores..."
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
              {BOS_STORE_STATUS_OPTIONS.map((option) => (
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
            onClick={() => bosStoresQuery.refetch()}
            loading={bosStoresQuery.isFetching && !bosStoresQuery.isLoading}
          >
            Refresh
          </Button>
        </div>

        <DataTable
          columns={columns}
          data={bosStoresQuery.data?.data ?? []}
          getRowId={(record) => record.id}
          sorting={sorting}
          onSortingChange={setSorting}
          isLoading={bosStoresQuery.isLoading || columnsLoading}
          isError={bosStoresQuery.isError}
          errorMessage={bosStoresQuery.error instanceof Error ? bosStoresQuery.error.message : undefined}
          onRetry={() => bosStoresQuery.refetch()}
          emptyTitle="No bos stores found"
          emptyDescription="Try adjusting your search or filters."
        />

        {bosStoresQuery.data ? (
          <Pagination
            page={page}
            pageSize={pageSize}
            totalItems={bosStoresQuery.data.total}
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
        title="Delete bos store"
        message={deleteTarget ? `Are you sure you want to delete ${deleteTarget.store_name}? This cannot be undone.` : undefined}
        destructive
        loading={deleteMutation.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      <ImportModal
        open={importOpen}
        moduleLabel="Bos Stores"
        onClose={() => setImportOpen(false)}
        onDownloadTemplate={(format) => downloadTemplateMutation.mutateAsync(format)}
        downloadingTemplate={downloadTemplateMutation.isPending}
        onImport={(file) => importMutation.mutateAsync(file)}
        importing={importMutation.isPending}
      />

    </div>
  )
}
