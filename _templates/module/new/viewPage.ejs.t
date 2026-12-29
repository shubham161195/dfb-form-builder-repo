---
to: "<%= hasAddEdit ? `src/features/${folder}/pages/${singular}ViewPage.tsx` : '' %>"
---
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useRoutePermissionGuard } from '@/auth/hooks'
import { Button } from '@/components/shared/Button'
import { Card } from '@/components/shared/Card'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { ErrorState } from '@/components/shared/ErrorState'
import { Loader } from '@/components/shared/Loader'
import { PageHeader } from '@/components/shared/PageHeader'
import { ROUTES } from '@/constants/routes'
<%_ if (!hasPageForms) { _%>
import { <%= singular %>FormModal } from '@/features/<%= folder %>/components/<%= singular %>FormModal'
<%_ } _%>
<%_ if (hasStatusField) { _%>
import { <%= singular %>StatusBadge } from '@/features/<%= folder %>/components/<%= singular %>StatusBadge'
<%_ } _%>
import { useDelete<%= singular %>Mutation, use<%= singular %>Query } from '@/features/<%= folder %>/hooks'
import { DynamicRecordDetails } from '@/forms/DynamicRecordDetails'
import styles from './<%= singular %>ViewPage.module.css'

export default function <%= singular %>ViewPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const <%= singularCamel %>Query = use<%= singular %>Query(id)
  const deleteMutation = useDelete<%= singular %>Mutation()
  const canUpdate = useRoutePermissionGuard(ROUTES.<%= pluralCamel %>, 'edit')
  const canDelete = useRoutePermissionGuard(ROUTES.<%= pluralCamel %>, 'delete')
<%_ if (!hasPageForms) { _%>
  const [isEditOpen, setIsEditOpen] = useState(false)
<%_ } _%>
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)

  if (<%= singularCamel %>Query.isLoading) {
    return <Loader fullHeight label="Loading <%= singularLower %>..." />
  }

  if (<%= singularCamel %>Query.isError || !<%= singularCamel %>Query.data) {
    return (
      <ErrorState title="<%= singularHuman %> not found" description="This <%= singularLower %> may have been deleted or the link is invalid.">
        <Button onClick={() => navigate(ROUTES.<%= pluralCamel %>)}>Back to <%= pluralHuman %></Button>
      </ErrorState>
    )
  }

  const <%= singularCamel %> = <%= singularCamel %>Query.data

  async function handleDelete() {
    await deleteMutation.mutateAsync(<%= singularCamel %>.id)
    navigate(ROUTES.<%= pluralCamel %>, { replace: true })
  }

  return (
    <div>
      <PageHeader
        title={String(<%= singularCamel %>.<%= displayField %>)}
        actions={
          <>
            {canUpdate ? (
              <Button variant="secondary" onClick={() => <%= hasPageForms ? `navigate(ROUTES.${singularCamel}Edit(${singularCamel}.id))` : 'setIsEditOpen(true)' %>}>
                Edit
              </Button>
            ) : null}
            {canDelete ? (
              <Button variant="danger" onClick={() => setIsDeleteOpen(true)}>
                Delete
              </Button>
            ) : null}
          </>
        }
      />

      <Card>
        <DynamicRecordDetails formId="<%= formId %>" record={<%= singularCamel %>} />
        <dl className={styles.grid}>
<%_ if (hasStatusField) { _%>
          <div className={styles.field}>
            <dt className={styles.label}>Status</dt>
            <dd className={styles.value}>
              <<%= singular %>StatusBadge status={<%= singularCamel %>.status} />
            </dd>
          </div>
<%_ } _%>
          <div className={styles.field}>
            <dt className={styles.label}>Created</dt>
            <%# ***** Start Form Builder Testing ***** %>
            <dd className={styles.value}>{<%= singularCamel %>.created_at || '-'}</dd>
            <%# **** End Form Builder Testing **** %>
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>Last updated</dt>
            <%# ***** Start Form Builder Testing ***** %>
            <dd className={styles.value}>{<%= singularCamel %>.updated_at || '-'}</dd>
            <%# **** End Form Builder Testing **** %>
          </div>
        </dl>
      </Card>

<%_ if (!hasPageForms) { _%>
      <<%= singular %>FormModal open={isEditOpen} <%= singularCamel %>={<%= singularCamel %>} onClose={() => setIsEditOpen(false)} />
<%_ } _%>

      <ConfirmDialog
        open={isDeleteOpen}
        title="Delete <%= singularLower %>"
        message={`Are you sure you want to delete ${<%= singularCamel %>.<%= displayField %>}? This cannot be undone.`}
        destructive
        loading={deleteMutation.isPending}
        onCancel={() => setIsDeleteOpen(false)}
        onConfirm={handleDelete}
      />
    </div>
  )
}
