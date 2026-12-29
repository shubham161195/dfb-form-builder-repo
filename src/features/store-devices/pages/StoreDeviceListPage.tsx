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
import { STORE_DEVICE_STATUS_OPTIONS } from '@/features/store-devices/constants'
import {
  useDeleteStoreDeviceMutation,
  useDownloadStoreDevicesImportTemplateMutation,
  useImportStoreDeviceMutation,
  useExportStoreDevicesExcel,
  useStoreDevicesQuery,
} from '@/features/store-devices/hooks'
import type { StoreDevice, StoreDevicesListParams, StoreDevicesSortField } from '@/features/store-devices/types'
import { useDebouncedValue } from '@/hooks'
import styles from './StoreDeviceListPage.module.css'

export default function StoreDeviceListPage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search)
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const [sorting, setSorting] = useState<SortingState>([{ id: 'device_type', desc: false }])
  const [deleteTarget, setDeleteTarget] = useState<StoreDevice | null>(null)
  const [importOpen, setImportOpen] = useState(false)

  const canCreate = useRoutePermissionGuard(ROUTES.storeDevices, 'add')
  const canUpdate = useRoutePermissionGuard(ROUTES.storeDevices, 'edit')
  const canDelete = useRoutePermissionGuard(ROUTES.storeDevices, 'delete')
  const canImport = useRoutePermissionGuard(ROUTES.storeDevices, 'import')

  useEffect(() => {
    const pendingModuleName = sessionStorage.getItem('admin-form-builder:pending-frontend-module-navigation')
    if (pendingModuleName === "storeDevice") {
      sessionStorage.removeItem('admin-form-builder:pending-frontend-module-navigation')
    }
    const previousTitle = document.title
    document.title = "Device Management"
    let keywords = document.querySelector('meta[name="keywords"]')
    const createdKeywords = !keywords
    if (!keywords) {
      keywords = document.createElement('meta')
      keywords.setAttribute('name', 'keywords')
      document.head.appendChild(keywords)
    }
    const previousKeywords = keywords.getAttribute('content')
    keywords.setAttribute('content', "Device Management")
    let description = document.querySelector('meta[name="description"]')
    const createdDescription = !description
    if (!description) {
      description = document.createElement('meta')
      description.setAttribute('name', 'description')
      document.head.appendChild(description)
    }
    const previousDescription = description.getAttribute('content')
    description.setAttribute('content', "Manage Device Management records.")
    return () => {
      document.title = previousTitle
      if (createdKeywords) keywords?.remove()
      else if (previousKeywords != null) keywords?.setAttribute('content', previousKeywords)
      if (createdDescription) description?.remove()
      else if (previousDescription != null) description?.setAttribute('content', previousDescription)
    }
  }, [])

  const params: StoreDevicesListParams = {
    page,
    pageSize,
    search: debouncedSearch || undefined,
    status: (status || undefined) as StoreDevicesListParams['status'],
    sortBy: sorting[0]?.id as StoreDevicesSortField | undefined,
    sortDirection: sorting[0]?.desc ? 'desc' : 'asc',
  }

  const storeDevicesQuery = useStoreDevicesQuery(params)
  const deleteMutation = useDeleteStoreDeviceMutation()
  const downloadTemplateMutation = useDownloadStoreDevicesImportTemplateMutation()
  const importMutation = useImportStoreDeviceMutation()
  const exportMutation = useExportStoreDevicesExcel()

  // Columns come from the same API-fetched form schema as the Add/Edit form (formId
  // "store-device-form") instead of a fixed set Hygen guessed at generation time — see
  // forms/useDynamicColumns.ts.
  const { columns, isLoading: columnsLoading } = useDynamicColumns<StoreDevice>({
    formId: 'store-device-form',
    onView: (record) => navigate(ROUTES.storeDeviceDetail(record.id)),
    onEdit: (record) => navigate(ROUTES.storeDeviceEdit(record.id)),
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
        title={"Device Management"}
        description={"Manage Device Management records."}
        actions={canCreate ? <Button onClick={() => navigate(ROUTES.storeDeviceCreate)}>Add Store Device</Button> : null}
      />

      <Card>
        <div className={styles.toolbar}>
          <SearchInput
            placeholder="Search store devices..."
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
              {STORE_DEVICE_STATUS_OPTIONS.map((option) => (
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
            onClick={() => storeDevicesQuery.refetch()}
            loading={storeDevicesQuery.isFetching && !storeDevicesQuery.isLoading}
          >
            Refresh
          </Button>
        </div>

        <DataTable
          columns={columns}
          data={storeDevicesQuery.data?.data ?? []}
          getRowId={(record) => record.id}
          sorting={sorting}
          onSortingChange={setSorting}
          isLoading={storeDevicesQuery.isLoading || columnsLoading}
          isError={storeDevicesQuery.isError}
          errorMessage={storeDevicesQuery.error instanceof Error ? storeDevicesQuery.error.message : undefined}
          onRetry={() => storeDevicesQuery.refetch()}
          emptyTitle="No store devices found"
          emptyDescription="Try adjusting your search or filters."
        />

        {storeDevicesQuery.data ? (
          <Pagination
            page={page}
            pageSize={pageSize}
            totalItems={storeDevicesQuery.data.total}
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
        title="Delete store device"
        message={deleteTarget ? `Are you sure you want to delete ${deleteTarget.device_type}? This cannot be undone.` : undefined}
        destructive
        loading={deleteMutation.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      <ImportModal
        open={importOpen}
        moduleLabel="Store Devices"
        onClose={() => setImportOpen(false)}
        onDownloadTemplate={(format) => downloadTemplateMutation.mutateAsync(format)}
        downloadingTemplate={downloadTemplateMutation.isPending}
        onImport={(file) => importMutation.mutateAsync(file)}
        importing={importMutation.isPending}
      />

    </div>
  )
}
