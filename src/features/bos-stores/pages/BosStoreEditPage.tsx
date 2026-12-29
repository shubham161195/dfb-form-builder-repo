import { useNavigate, useParams } from 'react-router-dom'
import { Button } from '@/components/shared/Button'
import { ErrorState } from '@/components/shared/ErrorState'
import { Loader } from '@/components/shared/Loader'
import { ROUTES } from '@/constants/routes'
import { BosStoreFormModal } from '@/features/bos-stores/components/BosStoreFormModal'
import { useBosStoreQuery } from '@/features/bos-stores/hooks'

export default function BosStoreEditPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const bosStoreQuery = useBosStoreQuery(id)

  if (bosStoreQuery.isLoading) {
    return <Loader fullHeight label="Loading bos store..." />
  }

  if (bosStoreQuery.isError || !bosStoreQuery.data) {
    return (
      <ErrorState title="Bos Store not found" description="This bos store may have been deleted or the link is invalid.">
        <Button onClick={() => navigate(ROUTES.bosStores)}>Back to Bos Stores</Button>
      </ErrorState>
    )
  }

  return (
    <BosStoreFormModal
      open
      asPage
      bosStore={bosStoreQuery.data}
      onClose={() => navigate(ROUTES.bosStores)}
    />
  )
}
