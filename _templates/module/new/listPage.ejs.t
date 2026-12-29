---
to: src/features/<%= folder %>/pages/<%= singular %>ListPage.tsx
---
import { useEffect, <%= isDynamicForm ? '' : 'useMemo, ' %>useState } from 'react'
<%_ if (hasAddEdit) { _%>
import { useNavigate } from 'react-router-dom'
<%_ } _%>
import type { SortingState } from '@tanstack/react-table'
<%_ if (hasAddEdit || hasApprovals) { _%>
import { useRoutePermissionGuard } from '@/auth/hooks'
<%_ } _%>
<%_ if (hasApprovals) { _%>
import { ApprovalReviewModal } from '@/components/shared/ApprovalReviewModal'
<%_ } _%>
import { Button } from '@/components/shared/Button'
import { Card } from '@/components/shared/Card'
<%_ if (hasAddEdit) { _%>
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { ImportModal } from '@/components/shared/ImportModal'
<%_ } _%>
import { PageHeader } from '@/components/shared/PageHeader'
import { Pagination } from '@/components/shared/Pagination'
import { SearchInput } from '@/components/shared/SearchInput'
<%_ if (hasEnumFields) { _%>
import { Select } from '@/components/shared/Select'
<%_ } _%>
import { DataTable } from '@/components/table'
import { DEFAULT_PAGE_SIZE } from '@/constants/constants'
<%_ if (hasAddEdit || hasApprovals) { _%>
import { ROUTES } from '@/constants/routes'
<%_ } _%>
<%_ if (hasApprovals) { _%>
import { useApproveRequestMutation, useRejectRequestMutation } from '@/features/approvals/hooks'
<%_ } _%>
<%_ if (isDynamicForm) { _%>
import { useDynamicColumns } from '@/forms'
<%_ } else { _%>
import { create<%= singular %>Columns } from '@/features/<%= folder %>/components/columns'
<%_ } _%>
<%_ if (hasAddEdit && !hasPageForms) { _%>
import { <%= singular %>FormModal } from '@/features/<%= folder %>/components/<%= singular %>FormModal'
<%_ } _%>
<%_ if (hasEnumFields) { _%>
import { <%= enumFields.map(function(f) { return f.optionsConstName }).join(', ') %> } from '@/features/<%= folder %>/constants'
<%_ } _%>
import {
<%_ if (hasAddEdit) { _%>
  useDelete<%= singular %>Mutation,
  useDownload<%= plural %>ImportTemplateMutation,
  useImport<%= singular %>Mutation,
<%_ } _%>
  useExport<%= plural %>Excel,
  use<%= plural %>Query,
} from '@/features/<%= folder %>/hooks'
import type { <%= hasAddEdit ? `${singular}, ` : '' %><%= plural %>ListParams, <%= plural %>SortField } from '@/features/<%= folder %>/types'
import { useDebouncedValue } from '@/hooks'
<%_ if (hasApprovals) { _%>
import type { RecordApproval } from '@/types/approval'
<%_ } _%>
import styles from './<%= singular %>ListPage.module.css'

export default function <%= singular %>ListPage() {
<%_ if (hasAddEdit) { _%>
  const navigate = useNavigate()
<%_ } _%>
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebouncedValue(search)
<%_ enumFields.forEach(function(field) { _%>
  const [<%= field.name %>, set<%= field.pascal %>] = useState('')
<%_ }) _%>
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const [sorting, setSorting] = useState<SortingState>([{ id: '<%= displayField %>', desc: false }])
<%_ if (hasAddEdit) { _%>
<%_ if (!hasPageForms) { _%>
  const [formModal, setFormModal] = useState<{ open: boolean; <%= singularCamel %>: <%= singular %> | null }>({
    open: false,
    <%= singularCamel %>: null,
  })
<%_ } _%>
  const [deleteTarget, setDeleteTarget] = useState<<%= singular %> | null>(null)
  const [importOpen, setImportOpen] = useState(false)
<%_ } _%>
<%_ if (hasApprovals) { _%>
  const [reviewApproval, setReviewApproval] = useState<RecordApproval | null>(null)
<%_ } _%>

<%_ if (hasAddEdit) { _%>
  const canCreate = useRoutePermissionGuard(ROUTES.<%= pluralCamel %>, 'add')
  const canUpdate = useRoutePermissionGuard(ROUTES.<%= pluralCamel %>, 'edit')
  const canDelete = useRoutePermissionGuard(ROUTES.<%= pluralCamel %>, 'delete')
  const canImport = useRoutePermissionGuard(ROUTES.<%= pluralCamel %>, 'import')
<%_ } _%>
<%_ if (hasApprovals) { _%>
  const canApprove = useRoutePermissionGuard(ROUTES.<%= pluralCamel %>, 'approval')
<%_ } _%>

  useEffect(() => {
    const pendingModuleName = sessionStorage.getItem('admin-form-builder:pending-frontend-module-navigation')
    if (pendingModuleName === <%- JSON.stringify(singularCamel) %>) {
      sessionStorage.removeItem('admin-form-builder:pending-frontend-module-navigation')
    }
    const previousTitle = document.title
    document.title = <%- JSON.stringify(seoTitle) %>
    let keywords = document.querySelector('meta[name="keywords"]')
    const createdKeywords = !keywords
    if (!keywords) {
      keywords = document.createElement('meta')
      keywords.setAttribute('name', 'keywords')
      document.head.appendChild(keywords)
    }
    const previousKeywords = keywords.getAttribute('content')
    keywords.setAttribute('content', <%- JSON.stringify(seoKeywords) %>)
    let description = document.querySelector('meta[name="description"]')
    const createdDescription = !description
    if (!description) {
      description = document.createElement('meta')
      description.setAttribute('name', 'description')
      document.head.appendChild(description)
    }
    const previousDescription = description.getAttribute('content')
    description.setAttribute('content', <%- JSON.stringify(seoDescription) %>)
    return () => {
      document.title = previousTitle
      if (createdKeywords) keywords?.remove()
      else if (previousKeywords != null) keywords?.setAttribute('content', previousKeywords)
      if (createdDescription) description?.remove()
      else if (previousDescription != null) description?.setAttribute('content', previousDescription)
    }
  }, [])

  const params: <%= plural %>ListParams = {
    page,
    pageSize,
    search: debouncedSearch || undefined,
<%_ enumFields.forEach(function(field) { _%>
    <%= field.name %>: (<%= field.name %> || undefined) as <%= plural %>ListParams['<%= field.name %>'],
<%_ }) _%>
    sortBy: sorting[0]?.id as <%= plural %>SortField | undefined,
    sortDirection: sorting[0]?.desc ? 'desc' : 'asc',
  }

  const <%= pluralCamel %>Query = use<%= plural %>Query(params)
<%_ if (hasAddEdit) { _%>
  const deleteMutation = useDelete<%= singular %>Mutation()
  const downloadTemplateMutation = useDownload<%= plural %>ImportTemplateMutation()
  const importMutation = useImport<%= singular %>Mutation()
<%_ } _%>
<%_ if (hasApprovals) { _%>
  const approveMutation = useApproveRequestMutation('<%= folder %>')
  const rejectMutation = useRejectRequestMutation('<%= folder %>')
<%_ } _%>
  const exportMutation = useExport<%= plural %>Excel()

<%_ if (isDynamicForm) { _%>
  // Columns come from the same API-fetched form schema as the Add/Edit form (formId
  // "<%= formId %>") instead of a fixed set Hygen guessed at generation time — see
  // forms/useDynamicColumns.ts.
  const { columns, isLoading: columnsLoading } = useDynamicColumns<<%= singular %>>({
    formId: '<%= formId %>',
    onView: (record) => navigate(ROUTES.<%= singularCamel %>Detail(record.id)),
    onEdit: (record) => <%= hasPageForms ? `navigate(ROUTES.${singularCamel}Edit(record.id))` : `setFormModal({ open: true, ${singularCamel}: record })` %>,
    onDelete: (record) => setDeleteTarget(record),
<%_ if (hasApprovals) { _%>
    onReviewApproval: (approval) => setReviewApproval(approval),
<%_ } _%>
    canUpdate,
    canDelete,
<%_ if (hasApprovals) { _%>
    canApprove,
<%_ } _%>
  })
<%_ } else { _%>
  const columns = useMemo(
    () =>
      create<%= singular %>Columns(<%_ if (hasColumnsOptions) { _%>{
<%_ if (hasAddEdit) { _%>
        onView: (record) => navigate(ROUTES.<%= singularCamel %>Detail(record.id)),
        onEdit: (record) => <%= hasPageForms ? `navigate(ROUTES.${singularCamel}Edit(record.id))` : `setFormModal({ open: true, ${singularCamel}: record })` %>,
        onDelete: (record) => setDeleteTarget(record),
        canUpdate,
        canDelete,
<%_ } _%>
<%_ if (hasApprovals) { _%>
        onReviewApproval: (approval) => setReviewApproval(approval),
        canApprove,
<%_ } _%>
      }<%_ } _%>),
    [<%- [hasAddEdit ? 'navigate, canUpdate, canDelete' : '', hasApprovals ? 'canApprove' : ''].filter(Boolean).join(', ') %>],
  )
<%_ } _%>

  function handleSearchChange(value: string) {
    setSearch(value)
    setPage(1)
  }

<%_ enumFields.forEach(function(field) { _%>
  function handle<%= field.pascal %>Change(value: string) {
    set<%= field.pascal %>(value)
    setPage(1)
  }

<%_ }) _%>
<%_ if (hasAddEdit) { _%>
  async function handleConfirmDelete() {
    if (!deleteTarget) {
      return
    }
    await deleteMutation.mutateAsync(deleteTarget.id)
    setDeleteTarget(null)
  }

<%_ } _%>
<%_ if (hasApprovals) { _%>
  async function handleApprove(requestId: number) {
    await approveMutation.mutateAsync(requestId)
    setReviewApproval(null)
  }

  async function handleReject(requestId: number, comment?: string) {
    await rejectMutation.mutateAsync({ requestId, comment })
    setReviewApproval(null)
  }

<%_ } _%>
  return (
    <div>
      <PageHeader
        title={<%- JSON.stringify(seoTitle) %>}
        description={<%- JSON.stringify(seoDescription) %>}
<%_ if (hasAddEdit) { _%>
        actions={canCreate ? <Button onClick={() => <%= hasPageForms ? `navigate(ROUTES.${singularCamel}Create)` : `setFormModal({ open: true, ${singularCamel}: null })` %>}>Add <%= singularHuman %></Button> : null}
<%_ } _%>
      />

      <Card>
        <div className={styles.toolbar}>
          <SearchInput
            placeholder="Search <%= pluralLower %>..."
            value={search}
            onChange={(event) => handleSearchChange(event.target.value)}
          />

<%_ enumFields.forEach(function(field) { _%>
          <div className={styles.filterItem}>
            <Select
              value={<%= field.name %>}
              onChange={(event) => handle<%= field.pascal %>Change(event.target.value)}
              aria-label="Filter by <%= field.label %>"
            >
              <option value="">All <%= field.label %></option>
              {<%= field.optionsConstName %>.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </div>

<%_ }) _%>
          <Button
            variant="secondary"
            onClick={() => exportMutation.mutate(params)}
            loading={exportMutation.isPending}
          >
            Export
          </Button>
<%_ if (hasAddEdit) { _%>
          {canImport ? (
            <Button variant="secondary" onClick={() => setImportOpen(true)}>
              Import
            </Button>
          ) : null}
<%_ } _%>
          <Button
            variant="secondary"
            onClick={() => <%= pluralCamel %>Query.refetch()}
            loading={<%= pluralCamel %>Query.isFetching && !<%= pluralCamel %>Query.isLoading}
          >
            Refresh
          </Button>
        </div>

        <DataTable
          columns={columns}
          data={<%= pluralCamel %>Query.data?.data ?? []}
          getRowId={(record) => record.id}
          sorting={sorting}
          onSortingChange={setSorting}
          isLoading={<%= pluralCamel %>Query.isLoading<%= isDynamicForm ? ' || columnsLoading' : '' %>}
          isError={<%= pluralCamel %>Query.isError}
          errorMessage={<%= pluralCamel %>Query.error instanceof Error ? <%= pluralCamel %>Query.error.message : undefined}
          onRetry={() => <%= pluralCamel %>Query.refetch()}
          emptyTitle="No <%= pluralLower %> found"
          emptyDescription="Try adjusting your search or filters."
        />

        {<%= pluralCamel %>Query.data ? (
          <Pagination
            page={page}
            pageSize={pageSize}
            totalItems={<%= pluralCamel %>Query.data.total}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size)
              setPage(1)
            }}
          />
        ) : null}
      </Card>

<%_ if (hasAddEdit) { _%>
<%_ if (!hasPageForms) { _%>
      <<%= singular %>FormModal
        open={formModal.open}
        <%= singularCamel %>={formModal.<%= singularCamel %>}
        onClose={() => setFormModal({ open: false, <%= singularCamel %>: null })}
      />
<%_ } _%>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete <%= singularLower %>"
        message={deleteTarget ? `Are you sure you want to delete ${deleteTarget.<%= displayField %>}? This cannot be undone.` : undefined}
        destructive
        loading={deleteMutation.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      <ImportModal
        open={importOpen}
        moduleLabel="<%= pluralHuman %>"
        onClose={() => setImportOpen(false)}
        onDownloadTemplate={(format) => downloadTemplateMutation.mutateAsync(format)}
        downloadingTemplate={downloadTemplateMutation.isPending}
        onImport={(file) => importMutation.mutateAsync(file)}
        importing={importMutation.isPending}
      />

<%_ } _%>
<%_ if (hasApprovals) { _%>
      <ApprovalReviewModal
        open={Boolean(reviewApproval)}
        approval={reviewApproval}
        canApprove={canApprove}
        approving={approveMutation.isPending}
        rejecting={rejectMutation.isPending}
        onClose={() => setReviewApproval(null)}
        onApprove={handleApprove}
        onReject={handleReject}
      />
<%_ } _%>
    </div>
  )
}
