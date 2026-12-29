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
import { PricePlanStatusBadge } from '@/features/price-plans/components/PricePlanStatusBadge'
import { useDeletePricePlanMutation, usePricePlanQuery } from '@/features/price-plans/hooks'
import { DynamicRecordDetails } from '@/forms/DynamicRecordDetails'
import styles from './PricePlanViewPage.module.css'

export default function PricePlanViewPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const pricePlanQuery = usePricePlanQuery(id)
  const deleteMutation = useDeletePricePlanMutation()
  const canUpdate = useRoutePermissionGuard(ROUTES.pricePlans, 'edit')
  const canDelete = useRoutePermissionGuard(ROUTES.pricePlans, 'delete')
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)

  if (pricePlanQuery.isLoading) {
    return <Loader fullHeight label="Loading price plan..." />
  }

  if (pricePlanQuery.isError || !pricePlanQuery.data) {
    return (
      <ErrorState title="Price Plan not found" description="This price plan may have been deleted or the link is invalid.">
        <Button onClick={() => navigate(ROUTES.pricePlans)}>Back to Price Plans</Button>
      </ErrorState>
    )
  }

  const pricePlan = pricePlanQuery.data

  async function handleDelete() {
    await deleteMutation.mutateAsync(pricePlan.id)
    navigate(ROUTES.pricePlans, { replace: true })
  }

  return (
    <div>
      <PageHeader
        title={String(pricePlan.sku_name)}
        actions={
          <>
            {canUpdate ? (
              <Button variant="secondary" onClick={() => navigate(ROUTES.pricePlanEdit(pricePlan.id))}>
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
        <DynamicRecordDetails formId="price-plan-form" record={pricePlan} />
        <dl className={styles.grid}>
          <div className={styles.field}>
            <dt className={styles.label}>Status</dt>
            <dd className={styles.value}>
              <PricePlanStatusBadge status={pricePlan.status} />
            </dd>
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>Created</dt>
            
            <dd className={styles.value}>{pricePlan.created_at || '-'}</dd>
            
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>Last updated</dt>
            
            <dd className={styles.value}>{pricePlan.updated_at || '-'}</dd>
            
          </div>
        </dl>
      </Card>


      <ConfirmDialog
        open={isDeleteOpen}
        title="Delete price plan"
        message={`Are you sure you want to delete ${pricePlan.sku_name}? This cannot be undone.`}
        destructive
        loading={deleteMutation.isPending}
        onCancel={() => setIsDeleteOpen(false)}
        onConfirm={handleDelete}
      />
    </div>
  )
}
