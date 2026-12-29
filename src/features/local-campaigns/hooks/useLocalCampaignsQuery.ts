import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { localCampaignService } from '@/features/local-campaigns/services/localCampaignService'
import { localCampaignsKeys } from '@/features/local-campaigns/hooks/localCampaignsKeys'
import type { LocalCampaignsListParams } from '@/features/local-campaigns/types'

export function useLocalCampaignsQuery(params: LocalCampaignsListParams) {
  return useQuery({
    queryKey: localCampaignsKeys.list(params),
    queryFn: () => localCampaignService.list(params),
    placeholderData: keepPreviousData,
  })
}
