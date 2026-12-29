import { useNavigate, useParams } from 'react-router-dom'
import { Button } from '@/components/shared/Button'
import { ErrorState } from '@/components/shared/ErrorState'
import { Loader } from '@/components/shared/Loader'
import { ROUTES } from '@/constants/routes'
import { StoreStaffAccountFormModal } from '@/features/store-staff-accounts/components/StoreStaffAccountFormModal'
import { useStoreStaffAccountQuery } from '@/features/store-staff-accounts/hooks'

export default function StoreStaffAccountEditPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const storeStaffAccountQuery = useStoreStaffAccountQuery(id)

  if (storeStaffAccountQuery.isLoading) {
    return <Loader fullHeight label="Loading store staff account..." />
  }

  if (storeStaffAccountQuery.isError || !storeStaffAccountQuery.data) {
    return (
      <ErrorState title="Store Staff Account not found" description="This store staff account may have been deleted or the link is invalid.">
        <Button onClick={() => navigate(ROUTES.storeStaffAccounts)}>Back to Store Staff Accounts</Button>
      </ErrorState>
    )
  }

  return (
    <StoreStaffAccountFormModal
      open
      asPage
      storeStaffAccount={storeStaffAccountQuery.data}
      onClose={() => navigate(ROUTES.storeStaffAccounts)}
    />
  )
}
