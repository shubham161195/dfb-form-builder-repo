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
import { SalesInsightStatusBadge } from '@/features/sales-insights/components/SalesInsightStatusBadge'
import { useDeleteSalesInsightMutation, useSalesInsightQuery } from '@/features/sales-insights/hooks'
import { DynamicRecordDetails } from '@/forms/DynamicRecordDetails'
import styles from './SalesInsightViewPage.module.css'

export default function SalesInsightViewPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const salesInsightQuery = useSalesInsightQuery(id)
  const deleteMutation = useDeleteSalesInsightMutation()
  const canUpdate = useRoutePermissionGuard(ROUTES.salesInsights, 'edit')
  const canDelete = useRoutePermissionGuard(ROUTES.salesInsights, 'delete')
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)

  if (salesInsightQuery.isLoading) {
    return <Loader fullHeight label="Loading sales insight..." />
  }

  if (salesInsightQuery.isError || !salesInsightQuery.data) {
    return (
      <ErrorState title="Sales Insight not found" description="This sales insight may have been deleted or the link is invalid.">
        <Button onClick={() => navigate(ROUTES.salesInsights)}>Back to Sales Insights</Button>
      </ErrorState>
    )
  }

  const salesInsight = salesInsightQuery.data

  async function handleDelete() {
    await deleteMutation.mutateAsync(salesInsight.id)
    navigate(ROUTES.salesInsights, { replace: true })
  }

  return (
    <div>
      <PageHeader
        title={String(salesInsight.report_name)}
        actions={
          <>
            {canUpdate ? (
              <Button variant="secondary" onClick={() => navigate(ROUTES.salesInsightEdit(salesInsight.id))}>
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
        <DynamicRecordDetails formId="sales-insight-form" record={salesInsight} />
        <dl className={styles.grid}>
          <div className={styles.field}>
            <dt className={styles.label}>Status</dt>
            <dd className={styles.value}>
              <SalesInsightStatusBadge status={salesInsight.status} />
            </dd>
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>Created</dt>
            
            <dd className={styles.value}>{salesInsight.created_at || '-'}</dd>
            
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>Last updated</dt>
            
            <dd className={styles.value}>{salesInsight.updated_at || '-'}</dd>
            
          </div>
        </dl>
      </Card>


      <ConfirmDialog
        open={isDeleteOpen}
        title="Delete sales insight"
        message={`Are you sure you want to delete ${salesInsight.report_name}? This cannot be undone.`}
        destructive
        loading={deleteMutation.isPending}
        onCancel={() => setIsDeleteOpen(false)}
        onConfirm={handleDelete}
      />
    </div>
  )
}
