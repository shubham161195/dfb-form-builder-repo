import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { centralVendorService } from '@/features/central-vendors/services/centralVendorService'
import { centralVendorsKeys } from '@/features/central-vendors/hooks/centralVendorsKeys'
import type { CentralVendorsListParams } from '@/features/central-vendors/types'

export function useCentralVendorsQuery(params: CentralVendorsListParams) {
  return useQuery({
    queryKey: centralVendorsKeys.list(params),
    queryFn: () => centralVendorService.list(params),
    placeholderData: keepPreviousData,
  })
}
