import { useQuery } from '@tanstack/react-query'
import { bosStoreService } from '@/features/bos-stores/services/bosStoreService'
import { bosStoresKeys } from '@/features/bos-stores/hooks/bosStoresKeys'

export function useBosStoreQuery(id: string | undefined) {
  return useQuery({
    queryKey: bosStoresKeys.detail(id ?? ''),
    queryFn: () => bosStoreService.getById(id as string),
    enabled: Boolean(id),
  })
}
