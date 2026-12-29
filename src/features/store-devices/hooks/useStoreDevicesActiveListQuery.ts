import { useQuery } from '@tanstack/react-query'
import { storeDeviceService } from '@/features/store-devices/services/storeDeviceService'
import { storeDevicesKeys } from '@/features/store-devices/hooks/storeDevicesKeys'
import type { StoreDevicesListParams } from '@/features/store-devices/types'

// Infrastructure only — nothing in this module calls this yet. Wire it up when another module
// needs storeDevices as a dropdown/reference-data source (see the generator README's
// "Standard module APIs" section), the same way roles/active/list exists today.
export function useStoreDevicesActiveListQuery(params: StoreDevicesListParams) {
  return useQuery({
    queryKey: storeDevicesKeys.activeList(params),
    queryFn: () => storeDeviceService.activeList(params),
  })
}
