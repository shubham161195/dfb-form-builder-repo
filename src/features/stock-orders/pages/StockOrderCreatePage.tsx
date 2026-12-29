import { useNavigate } from 'react-router-dom'
import { ROUTES } from '@/constants/routes'
import { StockOrderFormModal } from '@/features/stock-orders/components/StockOrderFormModal'

export default function StockOrderCreatePage() {
  const navigate = useNavigate()

  return (
    <StockOrderFormModal
      open
      asPage
      onClose={() => navigate(ROUTES.stockOrders)}
    />
  )
}
