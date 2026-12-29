import { useQuery } from '@tanstack/react-query'
import { qaComprehensiveFieldCoverage20261105Service } from '@/features/qa-comprehensive-field-coverage20261105s/services/qaComprehensiveFieldCoverage20261105Service'
import { qaComprehensiveFieldCoverage20261105sKeys } from '@/features/qa-comprehensive-field-coverage20261105s/hooks/qaComprehensiveFieldCoverage20261105sKeys'
import type { QaComprehensiveFieldCoverage20261105sListParams } from '@/features/qa-comprehensive-field-coverage20261105s/types'

// Infrastructure only — nothing in this module calls this yet. Wire it up when another module
// needs qaComprehensiveFieldCoverage20261105s as a dropdown/reference-data source (see the generator README's
// "Standard module APIs" section), the same way roles/active/list exists today.
export function useQaComprehensiveFieldCoverage20261105sActiveListQuery(params: QaComprehensiveFieldCoverage20261105sListParams) {
  return useQuery({
    queryKey: qaComprehensiveFieldCoverage20261105sKeys.activeList(params),
    queryFn: () => qaComprehensiveFieldCoverage20261105Service.activeList(params),
  })
}
