import { useNavigate, useParams } from 'react-router-dom'
import { Button } from '@/components/shared/Button'
import { ErrorState } from '@/components/shared/ErrorState'
import { Loader } from '@/components/shared/Loader'
import { ROUTES } from '@/constants/routes'
import { QaComprehensiveFieldCoverage20261105FormModal } from '@/features/qa-comprehensive-field-coverage20261105s/components/QaComprehensiveFieldCoverage20261105FormModal'
import { useQaComprehensiveFieldCoverage20261105Query } from '@/features/qa-comprehensive-field-coverage20261105s/hooks'

export default function QaComprehensiveFieldCoverage20261105EditPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const qaComprehensiveFieldCoverage20261105Query = useQaComprehensiveFieldCoverage20261105Query(id)

  if (qaComprehensiveFieldCoverage20261105Query.isLoading) {
    return <Loader fullHeight label="Loading qa comprehensive field coverage20261105..." />
  }

  if (qaComprehensiveFieldCoverage20261105Query.isError || !qaComprehensiveFieldCoverage20261105Query.data) {
    return (
      <ErrorState title="Qa Comprehensive Field Coverage20261105 not found" description="This qa comprehensive field coverage20261105 may have been deleted or the link is invalid.">
        <Button onClick={() => navigate(ROUTES.qaComprehensiveFieldCoverage20261105s)}>Back to Qa Comprehensive Field Coverage20261105s</Button>
      </ErrorState>
    )
  }

  return (
    <QaComprehensiveFieldCoverage20261105FormModal
      open
      asPage
      qaComprehensiveFieldCoverage20261105={qaComprehensiveFieldCoverage20261105Query.data}
      onClose={() => navigate(ROUTES.qaComprehensiveFieldCoverage20261105s)}
    />
  )
}
