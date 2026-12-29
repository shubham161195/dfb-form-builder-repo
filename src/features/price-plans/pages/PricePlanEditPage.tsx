import { useNavigate, useParams } from 'react-router-dom'
import { Button } from '@/components/shared/Button'
import { ErrorState } from '@/components/shared/ErrorState'
import { Loader } from '@/components/shared/Loader'
import { ROUTES } from '@/constants/routes'
import { PricePlanFormModal } from '@/features/price-plans/components/PricePlanFormModal'
import { usePricePlanQuery } from '@/features/price-plans/hooks'

export default function PricePlanEditPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const pricePlanQuery = usePricePlanQuery(id)

  if (pricePlanQuery.isLoading) {
    return <Loader fullHeight label="Loading price plan..." />
  }

  if (pricePlanQuery.isError || !pricePlanQuery.data) {
    return (
      <ErrorState title="Price Plan not found" description="This price plan may have been deleted or the link is invalid.">
        <Button onClick={() => navigate(ROUTES.pricePlans)}>Back to Price Plans</Button>
      </ErrorState>
    )
  }

  return (
    <PricePlanFormModal
      open
      asPage
      pricePlan={pricePlanQuery.data}
      onClose={() => navigate(ROUTES.pricePlans)}
    />
  )
}
