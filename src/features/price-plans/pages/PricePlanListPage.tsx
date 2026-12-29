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
import { PRICE_PLAN_STATUS_OPTIONS } from '@/features/price-plans/constants'
import {
  useDeletePricePlanMutation,
  useDownloadPricePlansImportTemplateMutation,
  useImportPricePlanMutation,
  useExportPricePlansExcel,
  usePricePlansQuery,
} from '@/features/price-plans/hooks'
import type { PricePlan, PricePlansListParams, PricePlansSortField } from '@/features/price-plans/types'
import { useDebouncedValue } from '@/hooks'
import styles from './PricePlanListPage.module.css'

export default function PricePlanListPage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search)
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const [sorting, setSorting] = useState<SortingState>([{ id: 'sku_name', desc: false }])
  const [deleteTarget, setDeleteTarget] = useState<PricePlan | null>(null)
  const [importOpen, setImportOpen] = useState(false)

  const canCreate = useRoutePermissionGuard(ROUTES.pricePlans, 'add')
  const canUpdate = useRoutePermissionGuard(ROUTES.pricePlans, 'edit')
  const canDelete = useRoutePermissionGuard(ROUTES.pricePlans, 'delete')
  const canImport = useRoutePermissionGuard(ROUTES.pricePlans, 'import')

  useEffect(() => {
    const pendingModuleName = sessionStorage.getItem('admin-form-builder:pending-frontend-module-navigation')
    if (pendingModuleName === "pricePlan") {
      sessionStorage.removeItem('admin-form-builder:pending-frontend-module-navigation')
    }
    const previousTitle = document.title
    document.title = "Pricing"
    let keywords = document.querySelector('meta[name="keywords"]')
    const createdKeywords = !keywords
    if (!keywords) {
      keywords = document.createElement('meta')
      keywords.setAttribute('name', 'keywords')
      document.head.appendChild(keywords)
    }
    const previousKeywords = keywords.getAttribute('content')
    keywords.setAttribute('content', "Pricing")
    let description = document.querySelector('meta[name="description"]')
    const createdDescription = !description
    if (!description) {
      description = document.createElement('meta')
      description.setAttribute('name', 'description')
      document.head.appendChild(description)
    }
    const previousDescription = description.getAttribute('content')
    description.setAttribute('content', "Manage Pricing records.")
    return () => {
      document.title = previousTitle
      if (createdKeywords) keywords?.remove()
      else if (previousKeywords != null) keywords?.setAttribute('content', previousKeywords)
      if (createdDescription) description?.remove()
      else if (previousDescription != null) description?.setAttribute('content', previousDescription)
    }
  }, [])

  const params: PricePlansListParams = {
    page,
    pageSize,
    search: debouncedSearch || undefined,
    status: (status || undefined) as PricePlansListParams['status'],
    sortBy: sorting[0]?.id as PricePlansSortField | undefined,
    sortDirection: sorting[0]?.desc ? 'desc' : 'asc',
  }

  const pricePlansQuery = usePricePlansQuery(params)
  const deleteMutation = useDeletePricePlanMutation()
  const downloadTemplateMutation = useDownloadPricePlansImportTemplateMutation()
  const importMutation = useImportPricePlanMutation()
  const exportMutation = useExportPricePlansExcel()

  // Columns come from the same API-fetched form schema as the Add/Edit form (formId
  // "price-plan-form") instead of a fixed set Hygen guessed at generation time — see
  // forms/useDynamicColumns.ts.
  const { columns, isLoading: columnsLoading } = useDynamicColumns<PricePlan>({
    formId: 'price-plan-form',
    onView: (record) => navigate(ROUTES.pricePlanDetail(record.id)),
    onEdit: (record) => navigate(ROUTES.pricePlanEdit(record.id)),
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
        title={"Pricing"}
        description={"Manage Pricing records."}
        actions={canCreate ? <Button onClick={() => navigate(ROUTES.pricePlanCreate)}>Add Price Plan</Button> : null}
      />

      <Card>
        <div className={styles.toolbar}>
          <SearchInput
            placeholder="Search price plans..."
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
              {PRICE_PLAN_STATUS_OPTIONS.map((option) => (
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
            onClick={() => pricePlansQuery.refetch()}
            loading={pricePlansQuery.isFetching && !pricePlansQuery.isLoading}
          >
            Refresh
          </Button>
        </div>

        <DataTable
          columns={columns}
          data={pricePlansQuery.data?.data ?? []}
          getRowId={(record) => record.id}
          sorting={sorting}
          onSortingChange={setSorting}
          isLoading={pricePlansQuery.isLoading || columnsLoading}
          isError={pricePlansQuery.isError}
          errorMessage={pricePlansQuery.error instanceof Error ? pricePlansQuery.error.message : undefined}
          onRetry={() => pricePlansQuery.refetch()}
          emptyTitle="No price plans found"
          emptyDescription="Try adjusting your search or filters."
        />

        {pricePlansQuery.data ? (
          <Pagination
            page={page}
            pageSize={pageSize}
            totalItems={pricePlansQuery.data.total}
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
        title="Delete price plan"
        message={deleteTarget ? `Are you sure you want to delete ${deleteTarget.sku_name}? This cannot be undone.` : undefined}
        destructive
        loading={deleteMutation.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      <ImportModal
        open={importOpen}
        moduleLabel="Price Plans"
        onClose={() => setImportOpen(false)}
        onDownloadTemplate={(format) => downloadTemplateMutation.mutateAsync(format)}
        downloadingTemplate={downloadTemplateMutation.isPending}
        onImport={(file) => importMutation.mutateAsync(file)}
        importing={importMutation.isPending}
      />

    </div>
  )
}
