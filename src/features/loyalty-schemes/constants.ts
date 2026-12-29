import type { LoyaltySchemeStatus } from '@/features/loyalty-schemes/types'

export const LOYALTY_SCHEME_STATUS_OPTIONS: Array<{ value: LoyaltySchemeStatus; label: string }> = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
]

export function getLoyaltySchemeStatusLabel(value: LoyaltySchemeStatus) {
  return LOYALTY_SCHEME_STATUS_OPTIONS.find((option) => option.value === value)?.label ?? value
}

