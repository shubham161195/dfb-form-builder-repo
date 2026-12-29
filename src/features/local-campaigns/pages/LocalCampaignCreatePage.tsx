import { useNavigate } from 'react-router-dom'
import { ROUTES } from '@/constants/routes'
import { LocalCampaignFormModal } from '@/features/local-campaigns/components/LocalCampaignFormModal'

export default function LocalCampaignCreatePage() {
  const navigate = useNavigate()

  return (
    <LocalCampaignFormModal
      open
      asPage
      onClose={() => navigate(ROUTES.localCampaigns)}
    />
  )
}
