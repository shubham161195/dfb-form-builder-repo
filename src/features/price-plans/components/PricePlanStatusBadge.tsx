import { StatusBadge } from '@/components/shared/StatusBadge'
import type { PricePlanStatus } from '@/features/price-plans/types'

const TONE_BY_STATUS: Record<PricePlanStatus, 'success' | 'warning' | 'danger' | 'neutral' | 'info'> = {
  'active': 'success',
  'inactive': 'success',
}

const LABEL_BY_STATUS: Record<PricePlanStatus, string> = {
  'active': 'Active',
  'inactive': 'Inactive',
}

export function PricePlanStatusBadge({ status }: { status: PricePlanStatus }) {
  return <StatusBadge tone={TONE_BY_STATUS[status]}>{LABEL_BY_STATUS[status]}</StatusBadge>
}
