import type { SalesInsightStatus } from '@/features/sales-insights/types'

export const SALES_INSIGHT_STATUS_OPTIONS: Array<{ value: SalesInsightStatus; label: string }> = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
]

export function getSalesInsightStatusLabel(value: SalesInsightStatus) {
  return SALES_INSIGHT_STATUS_OPTIONS.find((option) => option.value === value)?.label ?? value
}

