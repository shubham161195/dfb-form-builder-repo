import { useNavigate, useParams } from 'react-router-dom'
import { Button } from '@/components/shared/Button'
import { ErrorState } from '@/components/shared/ErrorState'
import { Loader } from '@/components/shared/Loader'
import { ROUTES } from '@/constants/routes'
import { CentralVendorFormModal } from '@/features/central-vendors/components/CentralVendorFormModal'
import { useCentralVendorQuery } from '@/features/central-vendors/hooks'

export default function CentralVendorEditPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const centralVendorQuery = useCentralVendorQuery(id)

  if (centralVendorQuery.isLoading) {
    return <Loader fullHeight label="Loading central vendor..." />
  }

  if (centralVendorQuery.isError || !centralVendorQuery.data) {
    return (
      <ErrorState title="Central Vendor not found" description="This central vendor may have been deleted or the link is invalid.">
        <Button onClick={() => navigate(ROUTES.centralVendors)}>Back to Central Vendors</Button>
      </ErrorState>
    )
  }

  return (
    <CentralVendorFormModal
      open
      asPage
      centralVendor={centralVendorQuery.data}
      onClose={() => navigate(ROUTES.centralVendors)}
    />
  )
}
