import { useNavigate } from 'react-router-dom'
import { ROUTES } from '@/constants/routes'
import { DemoFormTestingFormModal } from '@/features/demo-form-testings/components/DemoFormTestingFormModal'

export default function DemoFormTestingCreatePage() {
  const navigate = useNavigate()

  return (
    <DemoFormTestingFormModal
      open
      asPage
      onClose={() => navigate(ROUTES.demoFormTestings)}
    />
  )
}
