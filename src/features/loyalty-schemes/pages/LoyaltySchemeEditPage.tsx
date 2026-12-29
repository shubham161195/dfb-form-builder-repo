import { useNavigate, useParams } from 'react-router-dom'
import { Button } from '@/components/shared/Button'
import { ErrorState } from '@/components/shared/ErrorState'
import { Loader } from '@/components/shared/Loader'
import { ROUTES } from '@/constants/routes'
import { LoyaltySchemeFormModal } from '@/features/loyalty-schemes/components/LoyaltySchemeFormModal'
import { useLoyaltySchemeQuery } from '@/features/loyalty-schemes/hooks'

export default function LoyaltySchemeEditPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const loyaltySchemeQuery = useLoyaltySchemeQuery(id)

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

  return (
    <LoyaltySchemeFormModal
      open
      asPage
      loyaltyScheme={loyaltySchemeQuery.data}
      onClose={() => navigate(ROUTES.loyaltySchemes)}
    />
  )
}
