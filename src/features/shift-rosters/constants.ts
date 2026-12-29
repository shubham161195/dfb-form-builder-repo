import type { ShiftRosterStatus } from '@/features/shift-rosters/types'

export const SHIFT_ROSTER_STATUS_OPTIONS: Array<{ value: ShiftRosterStatus; label: string }> = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
]

export function getShiftRosterStatusLabel(value: ShiftRosterStatus) {
  return SHIFT_ROSTER_STATUS_OPTIONS.find((option) => option.value === value)?.label ?? value
}

