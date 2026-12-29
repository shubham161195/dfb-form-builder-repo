import type { PricePlanStatus } from '@/features/price-plans/types'

export const PRICE_PLAN_STATUS_OPTIONS: Array<{ value: PricePlanStatus; label: string }> = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
]

export function getPricePlanStatusLabel(value: PricePlanStatus) {
  return PRICE_PLAN_STATUS_OPTIONS.find((option) => option.value === value)?.label ?? value
}

