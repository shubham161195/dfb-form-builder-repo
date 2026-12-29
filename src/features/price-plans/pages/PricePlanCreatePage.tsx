import { useNavigate } from 'react-router-dom'
import { ROUTES } from '@/constants/routes'
import { PricePlanFormModal } from '@/features/price-plans/components/PricePlanFormModal'

export default function PricePlanCreatePage() {
  const navigate = useNavigate()

  return (
    <PricePlanFormModal
      open
      asPage
      onClose={() => navigate(ROUTES.pricePlans)}
    />
  )
}
