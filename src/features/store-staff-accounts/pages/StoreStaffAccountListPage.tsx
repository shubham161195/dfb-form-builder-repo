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
import { STORE_STAFF_ACCOUNT_STATUS_OPTIONS } from '@/features/store-staff-accounts/constants'
import {
  useDeleteStoreStaffAccountMutation,
  useDownloadStoreStaffAccountsImportTemplateMutation,
  useImportStoreStaffAccountMutation,
  useExportStoreStaffAccountsExcel,
  useStoreStaffAccountsQuery,
} from '@/features/store-staff-accounts/hooks'
import type { StoreStaffAccount, StoreStaffAccountsListParams, StoreStaffAccountsSortField } from '@/features/store-staff-accounts/types'
import { useDebouncedValue } from '@/hooks'
import styles from './StoreStaffAccountListPage.module.css'

export default function StoreStaffAccountListPage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search)
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const [sorting, setSorting] = useState<SortingState>([{ id: 'staff_name', desc: false }])
  const [deleteTarget, setDeleteTarget] = useState<StoreStaffAccount | null>(null)
  const [importOpen, setImportOpen] = useState(false)

  const canCreate = useRoutePermissionGuard(ROUTES.storeStaffAccounts, 'add')
  const canUpdate = useRoutePermissionGuard(ROUTES.storeStaffAccounts, 'edit')
  const canDelete = useRoutePermissionGuard(ROUTES.storeStaffAccounts, 'delete')
  const canImport = useRoutePermissionGuard(ROUTES.storeStaffAccounts, 'import')

  useEffect(() => {
    const pendingModuleName = sessionStorage.getItem('admin-form-builder:pending-frontend-module-navigation')
    if (pendingModuleName === "storeStaffAccount") {
      sessionStorage.removeItem('admin-form-builder:pending-frontend-module-navigation')
    }
    const previousTitle = document.title
    document.title = "Store User Management"
    let keywords = document.querySelector('meta[name="keywords"]')
    const createdKeywords = !keywords
    if (!keywords) {
      keywords = document.createElement('meta')
      keywords.setAttribute('name', 'keywords')
      document.head.appendChild(keywords)
    }
    const previousKeywords = keywords.getAttribute('content')
    keywords.setAttribute('content', "Store User Management")
    let description = document.querySelector('meta[name="description"]')
    const createdDescription = !description
    if (!description) {
      description = document.createElement('meta')
      description.setAttribute('name', 'description')
      document.head.appendChild(description)
    }
    const previousDescription = description.getAttribute('content')
    description.setAttribute('content', "Manage Store User Management records.")
    return () => {
      document.title = previousTitle
      if (createdKeywords) keywords?.remove()
      else if (previousKeywords != null) keywords?.setAttribute('content', previousKeywords)
      if (createdDescription) description?.remove()
      else if (previousDescription != null) description?.setAttribute('content', previousDescription)
    }
  }, [])

  const params: StoreStaffAccountsListParams = {
    page,
    pageSize,
    search: debouncedSearch || undefined,
    status: (status || undefined) as StoreStaffAccountsListParams['status'],
    sortBy: sorting[0]?.id as StoreStaffAccountsSortField | undefined,
    sortDirection: sorting[0]?.desc ? 'desc' : 'asc',
  }

  const storeStaffAccountsQuery = useStoreStaffAccountsQuery(params)
  const deleteMutation = useDeleteStoreStaffAccountMutation()
  const downloadTemplateMutation = useDownloadStoreStaffAccountsImportTemplateMutation()
  const importMutation = useImportStoreStaffAccountMutation()
  const exportMutation = useExportStoreStaffAccountsExcel()

  // Columns come from the same API-fetched form schema as the Add/Edit form (formId
  // "store-staff-account-form") instead of a fixed set Hygen guessed at generation time — see
  // forms/useDynamicColumns.ts.
  const { columns, isLoading: columnsLoading } = useDynamicColumns<StoreStaffAccount>({
    formId: 'store-staff-account-form',
    onView: (record) => navigate(ROUTES.storeStaffAccountDetail(record.id)),
    onEdit: (record) => navigate(ROUTES.storeStaffAccountEdit(record.id)),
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
        title={"Store User Management"}
        description={"Manage Store User Management records."}
        actions={canCreate ? <Button onClick={() => navigate(ROUTES.storeStaffAccountCreate)}>Add Store Staff Account</Button> : null}
      />

      <Card>
        <div className={styles.toolbar}>
          <SearchInput
            placeholder="Search store staff accounts..."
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
              {STORE_STAFF_ACCOUNT_STATUS_OPTIONS.map((option) => (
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
            onClick={() => storeStaffAccountsQuery.refetch()}
            loading={storeStaffAccountsQuery.isFetching && !storeStaffAccountsQuery.isLoading}
          >
            Refresh
          </Button>
        </div>

        <DataTable
          columns={columns}
          data={storeStaffAccountsQuery.data?.data ?? []}
          getRowId={(record) => record.id}
          sorting={sorting}
          onSortingChange={setSorting}
          isLoading={storeStaffAccountsQuery.isLoading || columnsLoading}
          isError={storeStaffAccountsQuery.isError}
          errorMessage={storeStaffAccountsQuery.error instanceof Error ? storeStaffAccountsQuery.error.message : undefined}
          onRetry={() => storeStaffAccountsQuery.refetch()}
          emptyTitle="No store staff accounts found"
          emptyDescription="Try adjusting your search or filters."
        />

        {storeStaffAccountsQuery.data ? (
          <Pagination
            page={page}
            pageSize={pageSize}
            totalItems={storeStaffAccountsQuery.data.total}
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
        title="Delete store staff account"
        message={deleteTarget ? `Are you sure you want to delete ${deleteTarget.staff_name}? This cannot be undone.` : undefined}
        destructive
        loading={deleteMutation.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      <ImportModal
        open={importOpen}
        moduleLabel="Store Staff Accounts"
        onClose={() => setImportOpen(false)}
        onDownloadTemplate={(format) => downloadTemplateMutation.mutateAsync(format)}
        downloadingTemplate={downloadTemplateMutation.isPending}
        onImport={(file) => importMutation.mutateAsync(file)}
        importing={importMutation.isPending}
      />

    </div>
  )
}
