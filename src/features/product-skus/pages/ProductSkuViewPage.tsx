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
import { ProductSkuStatusBadge } from '@/features/product-skus/components/ProductSkuStatusBadge'
import { useDeleteProductSkuMutation, useProductSkuQuery } from '@/features/product-skus/hooks'
import { DynamicRecordDetails } from '@/forms/DynamicRecordDetails'
import styles from './ProductSkuViewPage.module.css'

export default function ProductSkuViewPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const productSkuQuery = useProductSkuQuery(id)
  const deleteMutation = useDeleteProductSkuMutation()
  const canUpdate = useRoutePermissionGuard(ROUTES.productSkus, 'edit')
  const canDelete = useRoutePermissionGuard(ROUTES.productSkus, 'delete')
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)

  if (productSkuQuery.isLoading) {
    return <Loader fullHeight label="Loading product sku..." />
  }

  if (productSkuQuery.isError || !productSkuQuery.data) {
    return (
      <ErrorState title="Product Sku not found" description="This product sku may have been deleted or the link is invalid.">
        <Button onClick={() => navigate(ROUTES.productSkus)}>Back to Product Skus</Button>
      </ErrorState>
    )
  }

  const productSku = productSkuQuery.data

  async function handleDelete() {
    await deleteMutation.mutateAsync(productSku.id)
    navigate(ROUTES.productSkus, { replace: true })
  }

  return (
    <div>
      <PageHeader
        title={String(productSku.sku_name)}
        actions={
          <>
            {canUpdate ? (
              <Button variant="secondary" onClick={() => navigate(ROUTES.productSkuEdit(productSku.id))}>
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
        <DynamicRecordDetails formId="product-sku-form" record={productSku} />
        <dl className={styles.grid}>
          <div className={styles.field}>
            <dt className={styles.label}>Status</dt>
            <dd className={styles.value}>
              <ProductSkuStatusBadge status={productSku.status} />
            </dd>
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>Created</dt>
            
            <dd className={styles.value}>{productSku.created_at || '-'}</dd>
            
          </div>
          <div className={styles.field}>
            <dt className={styles.label}>Last updated</dt>
            
            <dd className={styles.value}>{productSku.updated_at || '-'}</dd>
            
          </div>
        </dl>
      </Card>


      <ConfirmDialog
        open={isDeleteOpen}
        title="Delete product sku"
        message={`Are you sure you want to delete ${productSku.sku_name}? This cannot be undone.`}
        destructive
        loading={deleteMutation.isPending}
        onCancel={() => setIsDeleteOpen(false)}
        onConfirm={handleDelete}
      />
    </div>
  )
}
