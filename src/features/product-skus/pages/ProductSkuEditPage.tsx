import { useNavigate, useParams } from 'react-router-dom'
import { Button } from '@/components/shared/Button'
import { ErrorState } from '@/components/shared/ErrorState'
import { Loader } from '@/components/shared/Loader'
import { ROUTES } from '@/constants/routes'
import { ProductSkuFormModal } from '@/features/product-skus/components/ProductSkuFormModal'
import { useProductSkuQuery } from '@/features/product-skus/hooks'

export default function ProductSkuEditPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const productSkuQuery = useProductSkuQuery(id)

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

  return (
    <ProductSkuFormModal
      open
      asPage
      productSku={productSkuQuery.data}
      onClose={() => navigate(ROUTES.productSkus)}
    />
  )
}
