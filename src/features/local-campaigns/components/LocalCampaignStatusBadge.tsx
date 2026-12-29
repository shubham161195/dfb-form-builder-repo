import { StatusBadge } from '@/components/shared/StatusBadge'
import type { LocalCampaignStatus } from '@/features/local-campaigns/types'

const TONE_BY_STATUS: Record<LocalCampaignStatus, 'success' | 'warning' | 'danger' | 'neutral' | 'info'> = {
  'active': 'success',
  'inactive': 'success',
}

const LABEL_BY_STATUS: Record<LocalCampaignStatus, string> = {
  'active': 'Active',
  'inactive': 'Inactive',
}

export function LocalCampaignStatusBadge({ status }: { status: LocalCampaignStatus }) {
  return <StatusBadge tone={TONE_BY_STATUS[status]}>{LABEL_BY_STATUS[status]}</StatusBadge>
}
