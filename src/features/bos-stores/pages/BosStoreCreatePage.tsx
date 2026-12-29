import { useNavigate } from 'react-router-dom'
import { ROUTES } from '@/constants/routes'
import { BosStoreFormModal } from '@/features/bos-stores/components/BosStoreFormModal'

export default function BosStoreCreatePage() {
  const navigate = useNavigate()

  return (
    <BosStoreFormModal
      open
      asPage
      onClose={() => navigate(ROUTES.bosStores)}
    />
  )
}
