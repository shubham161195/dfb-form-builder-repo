import { useNavigate, useParams } from 'react-router-dom'
import { Button } from '@/components/shared/Button'
import { ErrorState } from '@/components/shared/ErrorState'
import { Loader } from '@/components/shared/Loader'
import { ROUTES } from '@/constants/routes'
import { SalesInsightFormModal } from '@/features/sales-insights/components/SalesInsightFormModal'
import { useSalesInsightQuery } from '@/features/sales-insights/hooks'

export default function SalesInsightEditPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const salesInsightQuery = useSalesInsightQuery(id)

  if (salesInsightQuery.isLoading) {
    return <Loader fullHeight label="Loading sales insight..." />
  }

  if (salesInsightQuery.isError || !salesInsightQuery.data) {
    return (
      <ErrorState title="Sales Insight not found" description="This sales insight may have been deleted or the link is invalid.">
        <Button onClick={() => navigate(ROUTES.salesInsights)}>Back to Sales Insights</Button>
      </ErrorState>
    )
  }

  return (
    <SalesInsightFormModal
      open
      asPage
      salesInsight={salesInsightQuery.data}
      onClose={() => navigate(ROUTES.salesInsights)}
    />
  )
}
