import { useNavigate } from 'react-router-dom'
import { ROUTES } from '@/constants/routes'
import { HqUserFormModal } from '@/features/hq-users/components/HqUserFormModal'

export default function HqUserCreatePage() {
  const navigate = useNavigate()

  return (
    <HqUserFormModal
      open
      asPage
      onClose={() => navigate(ROUTES.hqUsers)}
    />
  )
}
