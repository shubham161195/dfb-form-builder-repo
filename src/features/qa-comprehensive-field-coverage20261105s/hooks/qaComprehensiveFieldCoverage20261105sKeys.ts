import type { QaComprehensiveFieldCoverage20261105sListParams } from '@/features/qa-comprehensive-field-coverage20261105s/types'

export const qaComprehensiveFieldCoverage20261105sKeys = {
  all: ['qaComprehensiveFieldCoverage20261105s'] as const,
  lists: () => [...qaComprehensiveFieldCoverage20261105sKeys.all, 'list'] as const,
  list: (params: QaComprehensiveFieldCoverage20261105sListParams) => [...qaComprehensiveFieldCoverage20261105sKeys.lists(), params] as const,
  activeLists: () => [...qaComprehensiveFieldCoverage20261105sKeys.all, 'active-list'] as const,
  activeList: (params: QaComprehensiveFieldCoverage20261105sListParams) => [...qaComprehensiveFieldCoverage20261105sKeys.activeLists(), params] as const,
  details: () => [...qaComprehensiveFieldCoverage20261105sKeys.all, 'detail'] as const,
  detail: (id: string) => [...qaComprehensiveFieldCoverage20261105sKeys.details(), id] as const,
}
