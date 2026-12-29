import { useNavigate } from 'react-router-dom'
import { ROUTES } from '@/constants/routes'
import { StoreMasterFormModal } from '@/features/store-masters/components/StoreMasterFormModal'

export default function StoreMasterCreatePage() {
  const navigate = useNavigate()

  return (
    <StoreMasterFormModal
      open
      asPage
      onClose={() => navigate(ROUTES.storeMasters)}
    />
  )
}
