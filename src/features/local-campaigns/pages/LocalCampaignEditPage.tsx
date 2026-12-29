import { useNavigate, useParams } from 'react-router-dom'
import { Button } from '@/components/shared/Button'
import { ErrorState } from '@/components/shared/ErrorState'
import { Loader } from '@/components/shared/Loader'
import { ROUTES } from '@/constants/routes'
import { LocalCampaignFormModal } from '@/features/local-campaigns/components/LocalCampaignFormModal'
import { useLocalCampaignQuery } from '@/features/local-campaigns/hooks'

export default function LocalCampaignEditPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const localCampaignQuery = useLocalCampaignQuery(id)

  if (localCampaignQuery.isLoading) {
    return <Loader fullHeight label="Loading local campaign..." />
  }

  if (localCampaignQuery.isError || !localCampaignQuery.data) {
    return (
      <ErrorState title="Local Campaign not found" description="This local campaign may have been deleted or the link is invalid.">
        <Button onClick={() => navigate(ROUTES.localCampaigns)}>Back to Local Campaigns</Button>
      </ErrorState>
    )
  }

  return (
    <LocalCampaignFormModal
      open
      asPage
      localCampaign={localCampaignQuery.data}
      onClose={() => navigate(ROUTES.localCampaigns)}
    />
  )
}
