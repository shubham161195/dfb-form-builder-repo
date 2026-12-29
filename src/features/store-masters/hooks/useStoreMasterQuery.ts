import { useQuery } from '@tanstack/react-query'
import { storeMasterService } from '@/features/store-masters/services/storeMasterService'
import { storeMastersKeys } from '@/features/store-masters/hooks/storeMastersKeys'

export function useStoreMasterQuery(id: string | undefined) {
  return useQuery({
    queryKey: storeMastersKeys.detail(id ?? ''),
    queryFn: () => storeMasterService.getById(id as string),
    enabled: Boolean(id),
  })
}
