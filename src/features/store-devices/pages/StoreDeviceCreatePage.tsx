import { useNavigate } from 'react-router-dom'
import { ROUTES } from '@/constants/routes'
import { StoreDeviceFormModal } from '@/features/store-devices/components/StoreDeviceFormModal'

export default function StoreDeviceCreatePage() {
  const navigate = useNavigate()

  return (
    <StoreDeviceFormModal
      open
      asPage
      onClose={() => navigate(ROUTES.storeDevices)}
    />
  )
}
