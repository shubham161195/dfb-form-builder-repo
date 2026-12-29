import { useQuery } from '@tanstack/react-query'
import { localCampaignService } from '@/features/local-campaigns/services/localCampaignService'
import { localCampaignsKeys } from '@/features/local-campaigns/hooks/localCampaignsKeys'
import type { LocalCampaignsListParams } from '@/features/local-campaigns/types'

// Infrastructure only — nothing in this module calls this yet. Wire it up when another module
// needs localCampaigns as a dropdown/reference-data source (see the generator README's
// "Standard module APIs" section), the same way roles/active/list exists today.
export function useLocalCampaignsActiveListQuery(params: LocalCampaignsListParams) {
  return useQuery({
    queryKey: localCampaignsKeys.activeList(params),
    queryFn: () => localCampaignService.activeList(params),
  })
}
