import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { storeMasterService } from '@/features/store-masters/services/storeMasterService'
import { storeMastersKeys } from '@/features/store-masters/hooks/storeMastersKeys'
import type { StoreMastersListParams } from '@/features/store-masters/types'

export function useStoreMastersQuery(params: StoreMastersListParams) {
  return useQuery({
    queryKey: storeMastersKeys.list(params),
    queryFn: () => storeMasterService.list(params),
    placeholderData: keepPreviousData,
  })
}
