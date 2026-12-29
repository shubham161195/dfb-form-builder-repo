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
import { StoreClusterStatusBadge } from '@/features/store-clusters/components/StoreClusterStatusBadge'
import { useDeleteStoreClusterMutation, useStoreClusterQuery } from '@/features/store-clusters/hooks'
import { DynamicRecordDetails } from '@/forms/DynamicRecordDetails'
import styles from './StoreClusterViewPage.module.css'

export default function StoreClusterViewPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const storeClusterQuery = useStoreClusterQuery(id)
  const deleteMutation = useDeleteStoreClusterMutation()
  const canUpdate = useRoutePermissionGuard(ROUTES.storeClusters, 'edit')
  const canDelete = useRoutePermissionGuard(ROUTES.storeClusters, 'delete')
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)

  if (storeClusterQuery.isLoading) {
    return <Loader fullHeight label="Loading store cluster..." />
  }

  if (storeClusterQuery.isError || !storeClusterQuery.data) {
    return (
      <ErrorState title="Store Cluster not found" description="This store cluster may have been deleted or the link is invalid.">
        <Button onClick={() => navigate(ROUTES.storeClusters)}>Back to Store Clusters</Button>
      </ErrorState>
    )
  }

  const storeCluster = storeClusterQuery.data

  async function handleDelete() {
    await deleteMutation.mutateAsync(storeCluster.id)
    navigate(ROUTES.storeClusters, { replace: true })
  }

  return (
    <div>
      <PageHeader
        title={String(storeCluster.cluster_name)}
        actions={
          <>
            {canUpdate ? (
              <Button variant="secondary" onClick={() => navigate(ROUTES.storeClusterEdit(storeCluster.id))}>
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
        <DynamicRecordDetails formId="store-cluster-form" record={storeCluster} />
        <dl className={styles.grid}>
          <div className={styles.field}>
            <dt className={styles.label}>Status</dt>
            <dd className={styles.value}>
              <StoreClusterStatusBadge status={storeCluster.status} />
            </dd>
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>Created</dt>
            
            <dd className={styles.value}>{storeCluster.created_at || '-'}</dd>
            
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>Last updated</dt>
            
            <dd className={styles.value}>{storeCluster.updated_at || '-'}</dd>
            
          </div>
        </dl>
      </Card>


      <ConfirmDialog
        open={isDeleteOpen}
        title="Delete store cluster"
        message={`Are you sure you want to delete ${storeCluster.cluster_name}? This cannot be undone.`}
        destructive
        loading={deleteMutation.isPending}
        onCancel={() => setIsDeleteOpen(false)}
        onConfirm={handleDelete}
      />
    </div>
  )
}
