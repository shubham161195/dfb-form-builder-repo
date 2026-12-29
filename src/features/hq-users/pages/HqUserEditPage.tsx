import { useNavigate, useParams } from 'react-router-dom'
import { Button } from '@/components/shared/Button'
import { ErrorState } from '@/components/shared/ErrorState'
import { Loader } from '@/components/shared/Loader'
import { ROUTES } from '@/constants/routes'
import { HqUserFormModal } from '@/features/hq-users/components/HqUserFormModal'
import { useHqUserQuery } from '@/features/hq-users/hooks'

export default function HqUserEditPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const hqUserQuery = useHqUserQuery(id)

  if (hqUserQuery.isLoading) {
    return <Loader fullHeight label="Loading hq user..." />
  }

  if (hqUserQuery.isError || !hqUserQuery.data) {
    return (
      <ErrorState title="Hq User not found" description="This hq user may have been deleted or the link is invalid.">
        <Button onClick={() => navigate(ROUTES.hqUsers)}>Back to Hq Users</Button>
      </ErrorState>
    )
  }

  return (
    <HqUserFormModal
      open
      asPage
      hqUser={hqUserQuery.data}
      onClose={() => navigate(ROUTES.hqUsers)}
    />
  )
}
