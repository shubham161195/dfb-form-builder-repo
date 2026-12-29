import { useQuery } from '@tanstack/react-query'
import { storeDeviceService } from '@/features/store-devices/services/storeDeviceService'
import { storeDevicesKeys } from '@/features/store-devices/hooks/storeDevicesKeys'

export function useStoreDeviceQuery(id: string | undefined) {
  return useQuery({
    queryKey: storeDevicesKeys.detail(id ?? ''),
    queryFn: () => storeDeviceService.getById(id as string),
    enabled: Boolean(id),
  })
}
