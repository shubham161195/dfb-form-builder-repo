import { storeMastersApi } from '@/features/store-masters/api/storeMastersApi'
import type { CreateStoreMasterInput, UpdateStoreMasterInput, StoreMastersListParams } from '@/features/store-masters/types'

export const storeMasterService = {
  list: (params: StoreMastersListParams) => storeMastersApi.list(params),
  activeList: (params: StoreMastersListParams) => storeMastersApi.activeList(params),
  getById: (id: string) => storeMastersApi.getById(id),
  create: (input: CreateStoreMasterInput) => storeMastersApi.create(input),
  update: (input: UpdateStoreMasterInput) => storeMastersApi.update(input),
  remove: (id: string) => storeMastersApi.remove(id),
  downloadImportTemplate: (format: 'csv' | 'xlsx') => storeMastersApi.downloadImportTemplate(format),
  importFile: (file: File) => storeMastersApi.importFile(file),
  exportExcel: (params: StoreMastersListParams) => storeMastersApi.exportExcel(params),
}
