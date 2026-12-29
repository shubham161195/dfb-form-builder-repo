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
import { SHIFT_ROSTER_STATUS_OPTIONS } from '@/features/shift-rosters/constants'
import {
  useDeleteShiftRosterMutation,
  useDownloadShiftRostersImportTemplateMutation,
  useImportShiftRosterMutation,
  useExportShiftRostersExcel,
  useShiftRostersQuery,
} from '@/features/shift-rosters/hooks'
import type { ShiftRoster, ShiftRostersListParams, ShiftRostersSortField } from '@/features/shift-rosters/types'
import { useDebouncedValue } from '@/hooks'
import styles from './ShiftRosterListPage.module.css'

export default function ShiftRosterListPage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search)
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const [sorting, setSorting] = useState<SortingState>([{ id: 'staff_name', desc: false }])
  const [deleteTarget, setDeleteTarget] = useState<ShiftRoster | null>(null)
  const [importOpen, setImportOpen] = useState(false)

  const canCreate = useRoutePermissionGuard(ROUTES.shiftRosters, 'add')
  const canUpdate = useRoutePermissionGuard(ROUTES.shiftRosters, 'edit')
  const canDelete = useRoutePermissionGuard(ROUTES.shiftRosters, 'delete')
  const canImport = useRoutePermissionGuard(ROUTES.shiftRosters, 'import')

  useEffect(() => {
    const pendingModuleName = sessionStorage.getItem('admin-form-builder:pending-frontend-module-navigation')
    if (pendingModuleName === "shiftRoster") {
      sessionStorage.removeItem('admin-form-builder:pending-frontend-module-navigation')
    }
    const previousTitle = document.title
    document.title = "Staff and Shift"
    let keywords = document.querySelector('meta[name="keywords"]')
    const createdKeywords = !keywords
    if (!keywords) {
      keywords = document.createElement('meta')
      keywords.setAttribute('name', 'keywords')
      document.head.appendChild(keywords)
    }
    const previousKeywords = keywords.getAttribute('content')
    keywords.setAttribute('content', "Staff and Shift")
    let description = document.querySelector('meta[name="description"]')
    const createdDescription = !description
    if (!description) {
      description = document.createElement('meta')
      description.setAttribute('name', 'description')
      document.head.appendChild(description)
    }
    const previousDescription = description.getAttribute('content')
    description.setAttribute('content', "Manage Staff and Shift records.")
    return () => {
      document.title = previousTitle
      if (createdKeywords) keywords?.remove()
      else if (previousKeywords != null) keywords?.setAttribute('content', previousKeywords)
      if (createdDescription) description?.remove()
      else if (previousDescription != null) description?.setAttribute('content', previousDescription)
    }
  }, [])

  const params: ShiftRostersListParams = {
    page,
    pageSize,
    search: debouncedSearch || undefined,
    status: (status || undefined) as ShiftRostersListParams['status'],
    sortBy: sorting[0]?.id as ShiftRostersSortField | undefined,
    sortDirection: sorting[0]?.desc ? 'desc' : 'asc',
  }

  const shiftRostersQuery = useShiftRostersQuery(params)
  const deleteMutation = useDeleteShiftRosterMutation()
  const downloadTemplateMutation = useDownloadShiftRostersImportTemplateMutation()
  const importMutation = useImportShiftRosterMutation()
  const exportMutation = useExportShiftRostersExcel()

  // Columns come from the same API-fetched form schema as the Add/Edit form (formId
  // "shift-roster-form") instead of a fixed set Hygen guessed at generation time — see
  // forms/useDynamicColumns.ts.
  const { columns, isLoading: columnsLoading } = useDynamicColumns<ShiftRoster>({
    formId: 'shift-roster-form',
    onView: (record) => navigate(ROUTES.shiftRosterDetail(record.id)),
    onEdit: (record) => navigate(ROUTES.shiftRosterEdit(record.id)),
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
        title={"Staff and Shift"}
        description={"Manage Staff and Shift records."}
        actions={canCreate ? <Button onClick={() => navigate(ROUTES.shiftRosterCreate)}>Add Shift Roster</Button> : null}
      />

      <Card>
        <div className={styles.toolbar}>
          <SearchInput
            placeholder="Search shift rosters..."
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
              {SHIFT_ROSTER_STATUS_OPTIONS.map((option) => (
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
            onClick={() => shiftRostersQuery.refetch()}
            loading={shiftRostersQuery.isFetching && !shiftRostersQuery.isLoading}
          >
            Refresh
          </Button>
        </div>

        <DataTable
          columns={columns}
          data={shiftRostersQuery.data?.data ?? []}
          getRowId={(record) => record.id}
          sorting={sorting}
          onSortingChange={setSorting}
          isLoading={shiftRostersQuery.isLoading || columnsLoading}
          isError={shiftRostersQuery.isError}
          errorMessage={shiftRostersQuery.error instanceof Error ? shiftRostersQuery.error.message : undefined}
          onRetry={() => shiftRostersQuery.refetch()}
          emptyTitle="No shift rosters found"
          emptyDescription="Try adjusting your search or filters."
        />

        {shiftRostersQuery.data ? (
          <Pagination
            page={page}
            pageSize={pageSize}
            totalItems={shiftRostersQuery.data.total}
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
        title="Delete shift roster"
        message={deleteTarget ? `Are you sure you want to delete ${deleteTarget.staff_name}? This cannot be undone.` : undefined}
        destructive
        loading={deleteMutation.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      <ImportModal
        open={importOpen}
        moduleLabel="Shift Rosters"
        onClose={() => setImportOpen(false)}
        onDownloadTemplate={(format) => downloadTemplateMutation.mutateAsync(format)}
        downloadingTemplate={downloadTemplateMutation.isPending}
        onImport={(file) => importMutation.mutateAsync(file)}
        importing={importMutation.isPending}
      />

    </div>
  )
}
