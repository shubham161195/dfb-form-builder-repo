import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { storeDeviceService } from '@/features/store-devices/services/storeDeviceService'
import { storeDevicesKeys } from '@/features/store-devices/hooks/storeDevicesKeys'
import type { StoreDevicesListParams } from '@/features/store-devices/types'

export function useStoreDevicesQuery(params: StoreDevicesListParams) {
  return useQuery({
    queryKey: storeDevicesKeys.list(params),
    queryFn: () => storeDeviceService.list(params),
    placeholderData: keepPreviousData,
  })
}
