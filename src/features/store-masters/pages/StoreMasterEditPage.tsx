import { useNavigate, useParams } from 'react-router-dom'
import { Button } from '@/components/shared/Button'
import { ErrorState } from '@/components/shared/ErrorState'
import { Loader } from '@/components/shared/Loader'
import { ROUTES } from '@/constants/routes'
import { StoreMasterFormModal } from '@/features/store-masters/components/StoreMasterFormModal'
import { useStoreMasterQuery } from '@/features/store-masters/hooks'

export default function StoreMasterEditPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const storeMasterQuery = useStoreMasterQuery(id)

  if (storeMasterQuery.isLoading) {
    return <Loader fullHeight label="Loading store master..." />
  }

  if (storeMasterQuery.isError || !storeMasterQuery.data) {
    return (
      <ErrorState title="Store Master not found" description="This store master may have been deleted or the link is invalid.">
        <Button onClick={() => navigate(ROUTES.storeMasters)}>Back to Store Masters</Button>
      </ErrorState>
    )
  }

  return (
    <StoreMasterFormModal
      open
      asPage
      storeMaster={storeMasterQuery.data}
      onClose={() => navigate(ROUTES.storeMasters)}
    />
  )
}
