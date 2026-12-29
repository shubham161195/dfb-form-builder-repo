import { useNavigate } from 'react-router-dom'
import { ROUTES } from '@/constants/routes'
import { LoyaltySchemeFormModal } from '@/features/loyalty-schemes/components/LoyaltySchemeFormModal'

export default function LoyaltySchemeCreatePage() {
  const navigate = useNavigate()

  return (
    <LoyaltySchemeFormModal
      open
      asPage
      onClose={() => navigate(ROUTES.loyaltySchemes)}
    />
  )
}
