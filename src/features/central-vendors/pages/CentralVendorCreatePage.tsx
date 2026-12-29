import { useNavigate } from 'react-router-dom'
import { ROUTES } from '@/constants/routes'
import { CentralVendorFormModal } from '@/features/central-vendors/components/CentralVendorFormModal'

export default function CentralVendorCreatePage() {
  const navigate = useNavigate()

  return (
    <CentralVendorFormModal
      open
      asPage
      onClose={() => navigate(ROUTES.centralVendors)}
    />
  )
}
