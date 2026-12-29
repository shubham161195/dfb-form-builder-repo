import { useNavigate, useParams } from 'react-router-dom'
import { Button } from '@/components/shared/Button'
import { ErrorState } from '@/components/shared/ErrorState'
import { Loader } from '@/components/shared/Loader'
import { ROUTES } from '@/constants/routes'
import { OpsReportFormModal } from '@/features/ops-reports/components/OpsReportFormModal'
import { useOpsReportQuery } from '@/features/ops-reports/hooks'

export default function OpsReportEditPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const opsReportQuery = useOpsReportQuery(id)

  if (opsReportQuery.isLoading) {
    return <Loader fullHeight label="Loading ops report..." />
  }

  if (opsReportQuery.isError || !opsReportQuery.data) {
    return (
      <ErrorState title="Ops Report not found" description="This ops report may have been deleted or the link is invalid.">
        <Button onClick={() => navigate(ROUTES.opsReports)}>Back to Ops Reports</Button>
      </ErrorState>
    )
  }

  return (
    <OpsReportFormModal
      open
      asPage
      opsReport={opsReportQuery.data}
      onClose={() => navigate(ROUTES.opsReports)}
    />
  )
}
