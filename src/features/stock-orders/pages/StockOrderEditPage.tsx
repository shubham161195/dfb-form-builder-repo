import { useNavigate, useParams } from 'react-router-dom'
import { Button } from '@/components/shared/Button'
import { ErrorState } from '@/components/shared/ErrorState'
import { Loader } from '@/components/shared/Loader'
import { ROUTES } from '@/constants/routes'
import { StockOrderFormModal } from '@/features/stock-orders/components/StockOrderFormModal'
import { useStockOrderQuery } from '@/features/stock-orders/hooks'

export default function StockOrderEditPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const stockOrderQuery = useStockOrderQuery(id)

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

  return (
    <StockOrderFormModal
      open
      asPage
      stockOrder={stockOrderQuery.data}
      onClose={() => navigate(ROUTES.stockOrders)}
    />
  )
}
