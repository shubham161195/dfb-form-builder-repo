import { useQuery } from '@tanstack/react-query'
import { qaComprehensiveFieldCoverage20261105Service } from '@/features/qa-comprehensive-field-coverage20261105s/services/qaComprehensiveFieldCoverage20261105Service'
import { qaComprehensiveFieldCoverage20261105sKeys } from '@/features/qa-comprehensive-field-coverage20261105s/hooks/qaComprehensiveFieldCoverage20261105sKeys'

export function useQaComprehensiveFieldCoverage20261105Query(id: string | undefined) {
  return useQuery({
    queryKey: qaComprehensiveFieldCoverage20261105sKeys.detail(id ?? ''),
    queryFn: () => qaComprehensiveFieldCoverage20261105Service.getById(id as string),
    enabled: Boolean(id),
  })
}
