import { useQuery } from '@tanstack/react-query'
import { bosStoreService } from '@/features/bos-stores/services/bosStoreService'
import { bosStoresKeys } from '@/features/bos-stores/hooks/bosStoresKeys'
import type { BosStoresListParams } from '@/features/bos-stores/types'

// Infrastructure only — nothing in this module calls this yet. Wire it up when another module
// needs bosStores as a dropdown/reference-data source (see the generator README's
// "Standard module APIs" section), the same way roles/active/list exists today.
export function useBosStoresActiveListQuery(params: BosStoresListParams) {
  return useQuery({
    queryKey: bosStoresKeys.activeList(params),
    queryFn: () => bosStoreService.activeList(params),
  })
}
