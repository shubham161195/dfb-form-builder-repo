import { useNavigate, useParams } from 'react-router-dom'
import { Button } from '@/components/shared/Button'
import { ErrorState } from '@/components/shared/ErrorState'
import { Loader } from '@/components/shared/Loader'
import { ROUTES } from '@/constants/routes'
import { StoreClusterFormModal } from '@/features/store-clusters/components/StoreClusterFormModal'
import { useStoreClusterQuery } from '@/features/store-clusters/hooks'

export default function StoreClusterEditPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const storeClusterQuery = useStoreClusterQuery(id)

  if (storeClusterQuery.isLoading) {
    return <Loader fullHeight label="Loading store cluster..." />
  }

  if (storeClusterQuery.isError || !storeClusterQuery.data) {
    return (
      <ErrorState title="Store Cluster not found" description="This store cluster may have been deleted or the link is invalid.">
        <Button onClick={() => navigate(ROUTES.storeClusters)}>Back to Store Clusters</Button>
      </ErrorState>
    )
  }

  return (
    <StoreClusterFormModal
      open
      asPage
      storeCluster={storeClusterQuery.data}
      onClose={() => navigate(ROUTES.storeClusters)}
    />
  )
}
