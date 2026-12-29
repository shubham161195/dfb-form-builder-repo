import { useNavigate } from 'react-router-dom'
import { ROUTES } from '@/constants/routes'
import { StoreClusterFormModal } from '@/features/store-clusters/components/StoreClusterFormModal'

export default function StoreClusterCreatePage() {
  const navigate = useNavigate()

  return (
    <StoreClusterFormModal
      open
      asPage
      onClose={() => navigate(ROUTES.storeClusters)}
    />
  )
}
