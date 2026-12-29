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
import { StoreMasterStatusBadge } from '@/features/store-masters/components/StoreMasterStatusBadge'
import { useDeleteStoreMasterMutation, useStoreMasterQuery } from '@/features/store-masters/hooks'
import { DynamicRecordDetails } from '@/forms/DynamicRecordDetails'
import styles from './StoreMasterViewPage.module.css'

export default function StoreMasterViewPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const storeMasterQuery = useStoreMasterQuery(id)
  const deleteMutation = useDeleteStoreMasterMutation()
  const canUpdate = useRoutePermissionGuard(ROUTES.storeMasters, 'edit')
  const canDelete = useRoutePermissionGuard(ROUTES.storeMasters, 'delete')
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)

  if (storeMasterQuery.isLoading) {
    return <Loader fullHeight label="Loading store master..." />
  }

  if (storeMasterQuery.isError || !storeMasterQuery.data) {
    return (
      <ErrorState title="Store Master not found" description="This store master may have been deleted or the link is invalid.">
        <Button onClick={() => navigate(ROUTES.storeMasters)}>Back to Store Masters</Button>
      </ErrorState>
    )
  }

  const storeMaster = storeMasterQuery.data

  async function handleDelete() {
    await deleteMutation.mutateAsync(storeMaster.id)
    navigate(ROUTES.storeMasters, { replace: true })
  }

  return (
    <div>
      <PageHeader
        title={String(storeMaster.store_type)}
        actions={
          <>
            {canUpdate ? (
              <Button variant="secondary" onClick={() => navigate(ROUTES.storeMasterEdit(storeMaster.id))}>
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
        <DynamicRecordDetails formId="store-master-form" record={storeMaster} />
        <dl className={styles.grid}>
          <div className={styles.field}>
            <dt className={styles.label}>Status</dt>
            <dd className={styles.value}>
              <StoreMasterStatusBadge status={storeMaster.status} />
            </dd>
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>Created</dt>
            
            <dd className={styles.value}>{storeMaster.created_at || '-'}</dd>
            
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>Last updated</dt>
            
            <dd className={styles.value}>{storeMaster.updated_at || '-'}</dd>
            
          </div>
        </dl>
      </Card>


      <ConfirmDialog
        open={isDeleteOpen}
        title="Delete store master"
        message={`Are you sure you want to delete ${storeMaster.store_type}? This cannot be undone.`}
        destructive
        loading={deleteMutation.isPending}
        onCancel={() => setIsDeleteOpen(false)}
        onConfirm={handleDelete}
      />
    </div>
  )
}
