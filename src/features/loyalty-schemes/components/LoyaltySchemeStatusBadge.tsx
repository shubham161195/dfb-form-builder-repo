import { StatusBadge } from '@/components/shared/StatusBadge'
import type { LoyaltySchemeStatus } from '@/features/loyalty-schemes/types'

const TONE_BY_STATUS: Record<LoyaltySchemeStatus, 'success' | 'warning' | 'danger' | 'neutral' | 'info'> = {
  'active': 'success',
  'inactive': 'success',
}

const LABEL_BY_STATUS: Record<LoyaltySchemeStatus, string> = {
  'active': 'Active',
  'inactive': 'Inactive',
}

export function LoyaltySchemeStatusBadge({ status }: { status: LoyaltySchemeStatus }) {
  return <StatusBadge tone={TONE_BY_STATUS[status]}>{LABEL_BY_STATUS[status]}</StatusBadge>
}
