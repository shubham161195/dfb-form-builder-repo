import { useNavigate, useParams } from 'react-router-dom'
import { Button } from '@/components/shared/Button'
import { ErrorState } from '@/components/shared/ErrorState'
import { Loader } from '@/components/shared/Loader'
import { ROUTES } from '@/constants/routes'
import { StoreDeviceFormModal } from '@/features/store-devices/components/StoreDeviceFormModal'
import { useStoreDeviceQuery } from '@/features/store-devices/hooks'

export default function StoreDeviceEditPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const storeDeviceQuery = useStoreDeviceQuery(id)

  if (storeDeviceQuery.isLoading) {
    return <Loader fullHeight label="Loading store device..." />
  }

  if (storeDeviceQuery.isError || !storeDeviceQuery.data) {
    return (
      <ErrorState title="Store Device not found" description="This store device may have been deleted or the link is invalid.">
        <Button onClick={() => navigate(ROUTES.storeDevices)}>Back to Store Devices</Button>
      </ErrorState>
    )
  }

  return (
    <StoreDeviceFormModal
      open
      asPage
      storeDevice={storeDeviceQuery.data}
      onClose={() => navigate(ROUTES.storeDevices)}
    />
  )
}
