import { bosStoresApi } from '@/features/bos-stores/api/bosStoresApi'
import type { CreateBosStoreInput, UpdateBosStoreInput, BosStoresListParams } from '@/features/bos-stores/types'

export const bosStoreService = {
  list: (params: BosStoresListParams) => bosStoresApi.list(params),
  activeList: (params: BosStoresListParams) => bosStoresApi.activeList(params),
  getById: (id: string) => bosStoresApi.getById(id),
  create: (input: CreateBosStoreInput) => bosStoresApi.create(input),
  update: (input: UpdateBosStoreInput) => bosStoresApi.update(input),
  remove: (id: string) => bosStoresApi.remove(id),
  downloadImportTemplate: (format: 'csv' | 'xlsx') => bosStoresApi.downloadImportTemplate(format),
  importFile: (file: File) => bosStoresApi.importFile(file),
  exportExcel: (params: BosStoresListParams) => bosStoresApi.exportExcel(params),
}
