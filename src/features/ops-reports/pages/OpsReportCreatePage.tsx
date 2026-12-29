import { useNavigate } from 'react-router-dom'
import { ROUTES } from '@/constants/routes'
import { OpsReportFormModal } from '@/features/ops-reports/components/OpsReportFormModal'

export default function OpsReportCreatePage() {
  const navigate = useNavigate()

  return (
    <OpsReportFormModal
      open
      asPage
      onClose={() => navigate(ROUTES.opsReports)}
    />
  )
}
