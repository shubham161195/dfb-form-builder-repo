import type { LocalCampaignStatus } from '@/features/local-campaigns/types'

export const LOCAL_CAMPAIGN_STATUS_OPTIONS: Array<{ value: LocalCampaignStatus; label: string }> = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
]

export function getLocalCampaignStatusLabel(value: LocalCampaignStatus) {
  return LOCAL_CAMPAIGN_STATUS_OPTIONS.find((option) => option.value === value)?.label ?? value
}

