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
import { LOCAL_CAMPAIGN_STATUS_OPTIONS } from '@/features/local-campaigns/constants'
import {
  useDeleteLocalCampaignMutation,
  useDownloadLocalCampaignsImportTemplateMutation,
  useImportLocalCampaignMutation,
  useExportLocalCampaignsExcel,
  useLocalCampaignsQuery,
} from '@/features/local-campaigns/hooks'
import type { LocalCampaign, LocalCampaignsListParams, LocalCampaignsSortField } from '@/features/local-campaigns/types'
import { useDebouncedValue } from '@/hooks'
import styles from './LocalCampaignListPage.module.css'

export default function LocalCampaignListPage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search)
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const [sorting, setSorting] = useState<SortingState>([{ id: 'offer_name', desc: false }])
  const [deleteTarget, setDeleteTarget] = useState<LocalCampaign | null>(null)
  const [importOpen, setImportOpen] = useState(false)

  const canCreate = useRoutePermissionGuard(ROUTES.localCampaigns, 'add')
  const canUpdate = useRoutePermissionGuard(ROUTES.localCampaigns, 'edit')
  const canDelete = useRoutePermissionGuard(ROUTES.localCampaigns, 'delete')
  const canImport = useRoutePermissionGuard(ROUTES.localCampaigns, 'import')

  useEffect(() => {
    const pendingModuleName = sessionStorage.getItem('admin-form-builder:pending-frontend-module-navigation')
    if (pendingModuleName === "localCampaign") {
      sessionStorage.removeItem('admin-form-builder:pending-frontend-module-navigation')
    }
    const previousTitle = document.title
    document.title = "Local Loyalty"
    let keywords = document.querySelector('meta[name="keywords"]')
    const createdKeywords = !keywords
    if (!keywords) {
      keywords = document.createElement('meta')
      keywords.setAttribute('name', 'keywords')
      document.head.appendChild(keywords)
    }
    const previousKeywords = keywords.getAttribute('content')
    keywords.setAttribute('content', "Local Loyalty")
    let description = document.querySelector('meta[name="description"]')
    const createdDescription = !description
    if (!description) {
      description = document.createElement('meta')
      description.setAttribute('name', 'description')
      document.head.appendChild(description)
    }
    const previousDescription = description.getAttribute('content')
    description.setAttribute('content', "Manage Local Loyalty records.")
    return () => {
      document.title = previousTitle
      if (createdKeywords) keywords?.remove()
      else if (previousKeywords != null) keywords?.setAttribute('content', previousKeywords)
      if (createdDescription) description?.remove()
      else if (previousDescription != null) description?.setAttribute('content', previousDescription)
    }
  }, [])

  const params: LocalCampaignsListParams = {
    page,
    pageSize,
    search: debouncedSearch || undefined,
    status: (status || undefined) as LocalCampaignsListParams['status'],
    sortBy: sorting[0]?.id as LocalCampaignsSortField | undefined,
    sortDirection: sorting[0]?.desc ? 'desc' : 'asc',
  }

  const localCampaignsQuery = useLocalCampaignsQuery(params)
  const deleteMutation = useDeleteLocalCampaignMutation()
  const downloadTemplateMutation = useDownloadLocalCampaignsImportTemplateMutation()
  const importMutation = useImportLocalCampaignMutation()
  const exportMutation = useExportLocalCampaignsExcel()

  // Columns come from the same API-fetched form schema as the Add/Edit form (formId
  // "local-campaign-form") instead of a fixed set Hygen guessed at generation time — see
  // forms/useDynamicColumns.ts.
  const { columns, isLoading: columnsLoading } = useDynamicColumns<LocalCampaign>({
    formId: 'local-campaign-form',
    onView: (record) => navigate(ROUTES.localCampaignDetail(record.id)),
    onEdit: (record) => navigate(ROUTES.localCampaignEdit(record.id)),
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
        title={"Local Loyalty"}
        description={"Manage Local Loyalty records."}
        actions={canCreate ? <Button onClick={() => navigate(ROUTES.localCampaignCreate)}>Add Local Campaign</Button> : null}
      />

      <Card>
        <div className={styles.toolbar}>
          <SearchInput
            placeholder="Search local campaigns..."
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
              {LOCAL_CAMPAIGN_STATUS_OPTIONS.map((option) => (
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
            onClick={() => localCampaignsQuery.refetch()}
            loading={localCampaignsQuery.isFetching && !localCampaignsQuery.isLoading}
          >
            Refresh
          </Button>
        </div>

        <DataTable
          columns={columns}
          data={localCampaignsQuery.data?.data ?? []}
          getRowId={(record) => record.id}
          sorting={sorting}
          onSortingChange={setSorting}
          isLoading={localCampaignsQuery.isLoading || columnsLoading}
          isError={localCampaignsQuery.isError}
          errorMessage={localCampaignsQuery.error instanceof Error ? localCampaignsQuery.error.message : undefined}
          onRetry={() => localCampaignsQuery.refetch()}
          emptyTitle="No local campaigns found"
          emptyDescription="Try adjusting your search or filters."
        />

        {localCampaignsQuery.data ? (
          <Pagination
            page={page}
            pageSize={pageSize}
            totalItems={localCampaignsQuery.data.total}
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
        title="Delete local campaign"
        message={deleteTarget ? `Are you sure you want to delete ${deleteTarget.offer_name}? This cannot be undone.` : undefined}
        destructive
        loading={deleteMutation.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      <ImportModal
        open={importOpen}
        moduleLabel="Local Campaigns"
        onClose={() => setImportOpen(false)}
        onDownloadTemplate={(format) => downloadTemplateMutation.mutateAsync(format)}
        downloadingTemplate={downloadTemplateMutation.isPending}
        onImport={(file) => importMutation.mutateAsync(file)}
        importing={importMutation.isPending}
      />

    </div>
  )
}
