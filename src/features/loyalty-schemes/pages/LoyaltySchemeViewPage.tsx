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
import { LoyaltySchemeStatusBadge } from '@/features/loyalty-schemes/components/LoyaltySchemeStatusBadge'
import { useDeleteLoyaltySchemeMutation, useLoyaltySchemeQuery } from '@/features/loyalty-schemes/hooks'
import { DynamicRecordDetails } from '@/forms/DynamicRecordDetails'
import styles from './LoyaltySchemeViewPage.module.css'

export default function LoyaltySchemeViewPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const loyaltySchemeQuery = useLoyaltySchemeQuery(id)
  const deleteMutation = useDeleteLoyaltySchemeMutation()
  const canUpdate = useRoutePermissionGuard(ROUTES.loyaltySchemes, 'edit')
  const canDelete = useRoutePermissionGuard(ROUTES.loyaltySchemes, 'delete')
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)

  if (loyaltySchemeQuery.isLoading) {
    return <Loader fullHeight label="Loading loyalty scheme..." />
  }

  if (loyaltySchemeQuery.isError || !loyaltySchemeQuery.data) {
    return (
      <ErrorState title="Loyalty Scheme not found" description="This loyalty scheme may have been deleted or the link is invalid.">
        <Button onClick={() => navigate(ROUTES.loyaltySchemes)}>Back to Loyalty Schemes</Button>
      </ErrorState>
    )
  }

  const loyaltyScheme = loyaltySchemeQuery.data

  async function handleDelete() {
    await deleteMutation.mutateAsync(loyaltyScheme.id)
    navigate(ROUTES.loyaltySchemes, { replace: true })
  }

  return (
    <div>
      <PageHeader
        title={String(loyaltyScheme.customer_name)}
        actions={
          <>
            {canUpdate ? (
              <Button variant="secondary" onClick={() => navigate(ROUTES.loyaltySchemeEdit(loyaltyScheme.id))}>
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
        <DynamicRecordDetails formId="loyalty-scheme-form" record={loyaltyScheme} />
        <dl className={styles.grid}>
          <div className={styles.field}>
            <dt className={styles.label}>Status</dt>
            <dd className={styles.value}>
              <LoyaltySchemeStatusBadge status={loyaltyScheme.status} />
            </dd>
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>Created</dt>
            
            <dd className={styles.value}>{loyaltyScheme.created_at || '-'}</dd>
            
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>Last updated</dt>
            
            <dd className={styles.value}>{loyaltyScheme.updated_at || '-'}</dd>
            
          </div>
        </dl>
      </Card>


      <ConfirmDialog
        open={isDeleteOpen}
        title="Delete loyalty scheme"
        message={`Are you sure you want to delete ${loyaltyScheme.customer_name}? This cannot be undone.`}
        destructive
        loading={deleteMutation.isPending}
        onCancel={() => setIsDeleteOpen(false)}
        onConfirm={handleDelete}
      />
    </div>
  )
}
