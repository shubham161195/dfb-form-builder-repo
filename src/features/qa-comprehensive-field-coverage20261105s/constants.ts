import type { QaComprehensiveFieldCoverage20261105Status } from '@/features/qa-comprehensive-field-coverage20261105s/types'

export const QA_COMPREHENSIVE_FIELD_COVERAGE20261105_STATUS_OPTIONS: Array<{ value: QaComprehensiveFieldCoverage20261105Status; label: string }> = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
]

export function getQaComprehensiveFieldCoverage20261105StatusLabel(value: QaComprehensiveFieldCoverage20261105Status) {
  return QA_COMPREHENSIVE_FIELD_COVERAGE20261105_STATUS_OPTIONS.find((option) => option.value === value)?.label ?? value
}

