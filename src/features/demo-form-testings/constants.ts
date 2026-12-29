import type { DemoFormTestingStatus } from '@/features/demo-form-testings/types'

export const DEMO_FORM_TESTING_STATUS_OPTIONS: Array<{ value: DemoFormTestingStatus; label: string }> = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
]

export function getDemoFormTestingStatusLabel(value: DemoFormTestingStatus) {
  return DEMO_FORM_TESTING_STATUS_OPTIONS.find((option) => option.value === value)?.label ?? value
}

