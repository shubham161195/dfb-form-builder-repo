import { StatusBadge } from '@/components/shared/StatusBadge'
import type { StoreDeviceStatus } from '@/features/store-devices/types'

const TONE_BY_STATUS: Record<StoreDeviceStatus, 'success' | 'warning' | 'danger' | 'neutral' | 'info'> = {
  'active': 'success',
  'inactive': 'success',
}

const LABEL_BY_STATUS: Record<StoreDeviceStatus, string> = {
  'active': 'Active',
  'inactive': 'Inactive',
}

export function StoreDeviceStatusBadge({ status }: { status: StoreDeviceStatus }) {
  return <StatusBadge tone={TONE_BY_STATUS[status]}>{LABEL_BY_STATUS[status]}</StatusBadge>
}
