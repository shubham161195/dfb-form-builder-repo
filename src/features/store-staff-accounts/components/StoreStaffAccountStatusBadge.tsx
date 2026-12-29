import { StatusBadge } from '@/components/shared/StatusBadge'
import type { StoreStaffAccountStatus } from '@/features/store-staff-accounts/types'

const TONE_BY_STATUS: Record<StoreStaffAccountStatus, 'success' | 'warning' | 'danger' | 'neutral' | 'info'> = {
  'active': 'success',
  'inactive': 'success',
}

const LABEL_BY_STATUS: Record<StoreStaffAccountStatus, string> = {
  'active': 'Active',
  'inactive': 'Inactive',
}

export function StoreStaffAccountStatusBadge({ status }: { status: StoreStaffAccountStatus }) {
  return <StatusBadge tone={TONE_BY_STATUS[status]}>{LABEL_BY_STATUS[status]}</StatusBadge>
}
