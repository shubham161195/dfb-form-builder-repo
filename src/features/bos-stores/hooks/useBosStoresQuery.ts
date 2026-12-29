import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { bosStoreService } from '@/features/bos-stores/services/bosStoreService'
import { bosStoresKeys } from '@/features/bos-stores/hooks/bosStoresKeys'
import type { BosStoresListParams } from '@/features/bos-stores/types'

export function useBosStoresQuery(params: BosStoresListParams) {
  return useQuery({
    queryKey: bosStoresKeys.list(params),
    queryFn: () => bosStoreService.list(params),
    placeholderData: keepPreviousData,
  })
}
