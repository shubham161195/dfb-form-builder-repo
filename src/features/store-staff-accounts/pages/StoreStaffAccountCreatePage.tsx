import { useNavigate } from 'react-router-dom'
import { ROUTES } from '@/constants/routes'
import { StoreStaffAccountFormModal } from '@/features/store-staff-accounts/components/StoreStaffAccountFormModal'

export default function StoreStaffAccountCreatePage() {
  const navigate = useNavigate()

  return (
    <StoreStaffAccountFormModal
      open
      asPage
      onClose={() => navigate(ROUTES.storeStaffAccounts)}
    />
  )
}
