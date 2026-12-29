import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { qaComprehensiveFieldCoverage20261105Service } from '@/features/qa-comprehensive-field-coverage20261105s/services/qaComprehensiveFieldCoverage20261105Service'
import { qaComprehensiveFieldCoverage20261105sKeys } from '@/features/qa-comprehensive-field-coverage20261105s/hooks/qaComprehensiveFieldCoverage20261105sKeys'
import type { QaComprehensiveFieldCoverage20261105sListParams } from '@/features/qa-comprehensive-field-coverage20261105s/types'

export function useQaComprehensiveFieldCoverage20261105sQuery(params: QaComprehensiveFieldCoverage20261105sListParams) {
  return useQuery({
    queryKey: qaComprehensiveFieldCoverage20261105sKeys.list(params),
    queryFn: () => qaComprehensiveFieldCoverage20261105Service.list(params),
    placeholderData: keepPreviousData,
  })
}
