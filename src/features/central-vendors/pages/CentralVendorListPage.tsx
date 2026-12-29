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
import { CENTRAL_VENDOR_STATUS_OPTIONS } from '@/features/central-vendors/constants'
import {
  useDeleteCentralVendorMutation,
  useDownloadCentralVendorsImportTemplateMutation,
  useImportCentralVendorMutation,
  useExportCentralVendorsExcel,
  useCentralVendorsQuery,
} from '@/features/central-vendors/hooks'
import type { CentralVendor, CentralVendorsListParams, CentralVendorsSortField } from '@/features/central-vendors/types'
import { useDebouncedValue } from '@/hooks'
import styles from './CentralVendorListPage.module.css'

export default function CentralVendorListPage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search)
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const [sorting, setSorting] = useState<SortingState>([{ id: 'vendor_name', desc: false }])
  const [deleteTarget, setDeleteTarget] = useState<CentralVendor | null>(null)
  const [importOpen, setImportOpen] = useState(false)

  const canCreate = useRoutePermissionGuard(ROUTES.centralVendors, 'add')
  const canUpdate = useRoutePermissionGuard(ROUTES.centralVendors, 'edit')
  const canDelete = useRoutePermissionGuard(ROUTES.centralVendors, 'delete')
  const canImport = useRoutePermissionGuard(ROUTES.centralVendors, 'import')

  useEffect(() => {
    const pendingModuleName = sessionStorage.getItem('admin-form-builder:pending-frontend-module-navigation')
    if (pendingModuleName === "centralVendor") {
      sessionStorage.removeItem('admin-form-builder:pending-frontend-module-navigation')
    }
    const previousTitle = document.title
    document.title = "Vendor and Supplier"
    let keywords = document.querySelector('meta[name="keywords"]')
    const createdKeywords = !keywords
    if (!keywords) {
      keywords = document.createElement('meta')
      keywords.setAttribute('name', 'keywords')
      document.head.appendChild(keywords)
    }
    const previousKeywords = keywords.getAttribute('content')
    keywords.setAttribute('content', "Vendor and Supplier")
    let description = document.querySelector('meta[name="description"]')
    const createdDescription = !description
    if (!description) {
      description = document.createElement('meta')
      description.setAttribute('name', 'description')
      document.head.appendChild(description)
    }
    const previousDescription = description.getAttribute('content')
    description.setAttribute('content', "Manage Vendor and Supplier records.")
    return () => {
      document.title = previousTitle
      if (createdKeywords) keywords?.remove()
      else if (previousKeywords != null) keywords?.setAttribute('content', previousKeywords)
      if (createdDescription) description?.remove()
      else if (previousDescription != null) description?.setAttribute('content', previousDescription)
    }
  }, [])

  const params: CentralVendorsListParams = {
    page,
    pageSize,
    search: debouncedSearch || undefined,
    status: (status || undefined) as CentralVendorsListParams['status'],
    sortBy: sorting[0]?.id as CentralVendorsSortField | undefined,
    sortDirection: sorting[0]?.desc ? 'desc' : 'asc',
  }

  const centralVendorsQuery = useCentralVendorsQuery(params)
  const deleteMutation = useDeleteCentralVendorMutation()
  const downloadTemplateMutation = useDownloadCentralVendorsImportTemplateMutation()
  const importMutation = useImportCentralVendorMutation()
  const exportMutation = useExportCentralVendorsExcel()

  // Columns come from the same API-fetched form schema as the Add/Edit form (formId
  // "central-vendor-form") instead of a fixed set Hygen guessed at generation time — see
  // forms/useDynamicColumns.ts.
  const { columns, isLoading: columnsLoading } = useDynamicColumns<CentralVendor>({
    formId: 'central-vendor-form',
    onView: (record) => navigate(ROUTES.centralVendorDetail(record.id)),
    onEdit: (record) => navigate(ROUTES.centralVendorEdit(record.id)),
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
        title={"Vendor and Supplier"}
        description={"Manage Vendor and Supplier records."}
        actions={canCreate ? <Button onClick={() => navigate(ROUTES.centralVendorCreate)}>Add Central Vendor</Button> : null}
      />

      <Card>
        <div className={styles.toolbar}>
          <SearchInput
            placeholder="Search central vendors..."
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
              {CENTRAL_VENDOR_STATUS_OPTIONS.map((option) => (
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
            onClick={() => centralVendorsQuery.refetch()}
            loading={centralVendorsQuery.isFetching && !centralVendorsQuery.isLoading}
          >
            Refresh
          </Button>
        </div>

        <DataTable
          columns={columns}
          data={centralVendorsQuery.data?.data ?? []}
          getRowId={(record) => record.id}
          sorting={sorting}
          onSortingChange={setSorting}
          isLoading={centralVendorsQuery.isLoading || columnsLoading}
          isError={centralVendorsQuery.isError}
          errorMessage={centralVendorsQuery.error instanceof Error ? centralVendorsQuery.error.message : undefined}
          onRetry={() => centralVendorsQuery.refetch()}
          emptyTitle="No central vendors found"
          emptyDescription="Try adjusting your search or filters."
        />

        {centralVendorsQuery.data ? (
          <Pagination
            page={page}
            pageSize={pageSize}
            totalItems={centralVendorsQuery.data.total}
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
        title="Delete central vendor"
        message={deleteTarget ? `Are you sure you want to delete ${deleteTarget.vendor_name}? This cannot be undone.` : undefined}
        destructive
        loading={deleteMutation.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      <ImportModal
        open={importOpen}
        moduleLabel="Central Vendors"
        onClose={() => setImportOpen(false)}
        onDownloadTemplate={(format) => downloadTemplateMutation.mutateAsync(format)}
        downloadingTemplate={downloadTemplateMutation.isPending}
        onImport={(file) => importMutation.mutateAsync(file)}
        importing={importMutation.isPending}
      />

    </div>
  )
}
