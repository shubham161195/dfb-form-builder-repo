import { useNavigate, useParams } from 'react-router-dom'
import { Button } from '@/components/shared/Button'
import { ErrorState } from '@/components/shared/ErrorState'
import { Loader } from '@/components/shared/Loader'
import { ROUTES } from '@/constants/routes'
import { DemoFormTestingFormModal } from '@/features/demo-form-testings/components/DemoFormTestingFormModal'
import { useDemoFormTestingQuery } from '@/features/demo-form-testings/hooks'

export default function DemoFormTestingEditPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const demoFormTestingQuery = useDemoFormTestingQuery(id)

  if (demoFormTestingQuery.isLoading) {
    return <Loader fullHeight label="Loading demo form testing..." />
  }

  if (demoFormTestingQuery.isError || !demoFormTestingQuery.data) {
    return (
      <ErrorState title="Demo Form Testing not found" description="This demo form testing may have been deleted or the link is invalid.">
        <Button onClick={() => navigate(ROUTES.demoFormTestings)}>Back to Demo Form Testings</Button>
      </ErrorState>
    )
  }

  return (
    <DemoFormTestingFormModal
      open
      asPage
      demoFormTesting={demoFormTestingQuery.data}
      onClose={() => navigate(ROUTES.demoFormTestings)}
    />
  )
}
