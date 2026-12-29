import type { HqUserStatus } from '@/features/hq-users/types'

export const HQ_USER_STATUS_OPTIONS: Array<{ value: HqUserStatus; label: string }> = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
]

export function getHqUserStatusLabel(value: HqUserStatus) {
  return HQ_USER_STATUS_OPTIONS.find((option) => option.value === value)?.label ?? value
}

