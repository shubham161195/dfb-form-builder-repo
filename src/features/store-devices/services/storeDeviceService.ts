import { storeDevicesApi } from '@/features/store-devices/api/storeDevicesApi'
import type { CreateStoreDeviceInput, UpdateStoreDeviceInput, StoreDevicesListParams } from '@/features/store-devices/types'

export const storeDeviceService = {
  list: (params: StoreDevicesListParams) => storeDevicesApi.list(params),
  activeList: (params: StoreDevicesListParams) => storeDevicesApi.activeList(params),
  getById: (id: string) => storeDevicesApi.getById(id),
  create: (input: CreateStoreDeviceInput) => storeDevicesApi.create(input),
  update: (input: UpdateStoreDeviceInput) => storeDevicesApi.update(input),
  remove: (id: string) => storeDevicesApi.remove(id),
  downloadImportTemplate: (format: 'csv' | 'xlsx') => storeDevicesApi.downloadImportTemplate(format),
  importFile: (file: File) => storeDevicesApi.importFile(file),
  exportExcel: (params: StoreDevicesListParams) => storeDevicesApi.exportExcel(params),
}
