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
import { StockOrderStatusBadge } from '@/features/stock-orders/components/StockOrderStatusBadge'
import { useDeleteStockOrderMutation, useStockOrderQuery } from '@/features/stock-orders/hooks'
import { DynamicRecordDetails } from '@/forms/DynamicRecordDetails'
import styles from './StockOrderViewPage.module.css'

export default function StockOrderViewPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const stockOrderQuery = useStockOrderQuery(id)
  const deleteMutation = useDeleteStockOrderMutation()
  const canUpdate = useRoutePermissionGuard(ROUTES.stockOrders, 'edit')
  const canDelete = useRoutePermissionGuard(ROUTES.stockOrders, 'delete')
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)

  if (stockOrderQuery.isLoading) {
    return <Loader fullHeight label="Loading stock order..." />
  }

  if (stockOrderQuery.isError || !stockOrderQuery.data) {
    return (
      <ErrorState title="Stock Order not found" description="This stock order may have been deleted or the link is invalid.">
        <Button onClick={() => navigate(ROUTES.stockOrders)}>Back to Stock Orders</Button>
      </ErrorState>
    )
  }

  const stockOrder = stockOrderQuery.data

  async function handleDelete() {
    await deleteMutation.mutateAsync(stockOrder.id)
    navigate(ROUTES.stockOrders, { replace: true })
  }

  return (
    <div>
      <PageHeader
        title={String(stockOrder.order_id)}
        actions={
          <>
            {canUpdate ? (
              <Button variant="secondary" onClick={() => navigate(ROUTES.stockOrderEdit(stockOrder.id))}>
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
        <DynamicRecordDetails formId="stock-order-form" record={stockOrder} />
        <dl className={styles.grid}>
          <div className={styles.field}>
            <dt className={styles.label}>Status</dt>
            <dd className={styles.value}>
              <StockOrderStatusBadge status={stockOrder.status} />
            </dd>
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>Created</dt>
            
            <dd className={styles.value}>{stockOrder.created_at || '-'}</dd>
            
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>Last updated</dt>
            
            <dd className={styles.value}>{stockOrder.updated_at || '-'}</dd>
            
          </div>
        </dl>
      </Card>


      <ConfirmDialog
        open={isDeleteOpen}
        title="Delete stock order"
        message={`Are you sure you want to delete ${stockOrder.order_id}? This cannot be undone.`}
        destructive
        loading={deleteMutation.isPending}
        onCancel={() => setIsDeleteOpen(false)}
        onConfirm={handleDelete}
      />
    </div>
  )
}
