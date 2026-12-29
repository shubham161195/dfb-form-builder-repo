import { useQuery } from '@tanstack/react-query'
import { localCampaignService } from '@/features/local-campaigns/services/localCampaignService'
import { localCampaignsKeys } from '@/features/local-campaigns/hooks/localCampaignsKeys'

export function useLocalCampaignQuery(id: string | undefined) {
  return useQuery({
    queryKey: localCampaignsKeys.detail(id ?? ''),
    queryFn: () => localCampaignService.getById(id as string),
    enabled: Boolean(id),
  })
}
