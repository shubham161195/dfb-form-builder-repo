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
import { BosStoreStatusBadge } from '@/features/bos-stores/components/BosStoreStatusBadge'
import { useDeleteBosStoreMutation, useBosStoreQuery } from '@/features/bos-stores/hooks'
import { DynamicRecordDetails } from '@/forms/DynamicRecordDetails'
import styles from './BosStoreViewPage.module.css'

export default function BosStoreViewPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const bosStoreQuery = useBosStoreQuery(id)
  const deleteMutation = useDeleteBosStoreMutation()
  const canUpdate = useRoutePermissionGuard(ROUTES.bosStores, 'edit')
  const canDelete = useRoutePermissionGuard(ROUTES.bosStores, 'delete')
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)

  if (bosStoreQuery.isLoading) {
    return <Loader fullHeight label="Loading bos store..." />
  }

  if (bosStoreQuery.isError || !bosStoreQuery.data) {
    return (
      <ErrorState title="Bos Store not found" description="This bos store may have been deleted or the link is invalid.">
        <Button onClick={() => navigate(ROUTES.bosStores)}>Back to Bos Stores</Button>
      </ErrorState>
    )
  }

  const bosStore = bosStoreQuery.data

  async function handleDelete() {
    await deleteMutation.mutateAsync(bosStore.id)
    navigate(ROUTES.bosStores, { replace: true })
  }

  return (
    <div>
      <PageHeader
        title={String(bosStore.store_name)}
        actions={
          <>
            {canUpdate ? (
              <Button variant="secondary" onClick={() => navigate(ROUTES.bosStoreEdit(bosStore.id))}>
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
        <DynamicRecordDetails formId="bos-store-form" record={bosStore} />
        <dl className={styles.grid}>
          <div className={styles.field}>
            <dt className={styles.label}>Status</dt>
            <dd className={styles.value}>
              <BosStoreStatusBadge status={bosStore.status} />
            </dd>
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>Created</dt>
            
            <dd className={styles.value}>{bosStore.created_at || '-'}</dd>
            
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>Last updated</dt>
            
            <dd className={styles.value}>{bosStore.updated_at || '-'}</dd>
            
          </div>
        </dl>
      </Card>


      <ConfirmDialog
        open={isDeleteOpen}
        title="Delete bos store"
        message={`Are you sure you want to delete ${bosStore.store_name}? This cannot be undone.`}
        destructive
        loading={deleteMutation.isPending}
        onCancel={() => setIsDeleteOpen(false)}
        onConfirm={handleDelete}
      />
    </div>
  )
}
