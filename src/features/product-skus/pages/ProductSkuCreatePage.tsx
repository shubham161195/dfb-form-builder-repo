import { useNavigate } from 'react-router-dom'
import { ROUTES } from '@/constants/routes'
import { ProductSkuFormModal } from '@/features/product-skus/components/ProductSkuFormModal'

export default function ProductSkuCreatePage() {
  const navigate = useNavigate()

  return (
    <ProductSkuFormModal
      open
      asPage
      onClose={() => navigate(ROUTES.productSkus)}
    />
  )
}
