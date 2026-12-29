import { useNavigate } from 'react-router-dom'
import { ROUTES } from '@/constants/routes'
import { SalesInsightFormModal } from '@/features/sales-insights/components/SalesInsightFormModal'

export default function SalesInsightCreatePage() {
  const navigate = useNavigate()

  return (
    <SalesInsightFormModal
      open
      asPage
      onClose={() => navigate(ROUTES.salesInsights)}
    />
  )
}
