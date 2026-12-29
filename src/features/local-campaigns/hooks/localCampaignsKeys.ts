import type { LocalCampaignsListParams } from '@/features/local-campaigns/types'

export const localCampaignsKeys = {
  all: ['localCampaigns'] as const,
  lists: () => [...localCampaignsKeys.all, 'list'] as const,
  list: (params: LocalCampaignsListParams) => [...localCampaignsKeys.lists(), params] as const,
  activeLists: () => [...localCampaignsKeys.all, 'active-list'] as const,
  activeList: (params: LocalCampaignsListParams) => [...localCampaignsKeys.activeLists(), params] as const,
  details: () => [...localCampaignsKeys.all, 'detail'] as const,
  detail: (id: string) => [...localCampaignsKeys.details(), id] as const,
}
