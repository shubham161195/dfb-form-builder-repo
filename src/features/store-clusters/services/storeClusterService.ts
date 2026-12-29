import { storeClustersApi } from '@/features/store-clusters/api/storeClustersApi'
import type { CreateStoreClusterInput, UpdateStoreClusterInput, StoreClustersListParams } from '@/features/store-clusters/types'

export const storeClusterService = {
  list: (params: StoreClustersListParams) => storeClustersApi.list(params),
  activeList: (params: StoreClustersListParams) => storeClustersApi.activeList(params),
  getById: (id: string) => storeClustersApi.getById(id),
  create: (input: CreateStoreClusterInput) => storeClustersApi.create(input),
  update: (input: UpdateStoreClusterInput) => storeClustersApi.update(input),
  remove: (id: string) => storeClustersApi.remove(id),
  downloadImportTemplate: (format: 'csv' | 'xlsx') => storeClustersApi.downloadImportTemplate(format),
  importFile: (file: File) => storeClustersApi.importFile(file),
  exportExcel: (params: StoreClustersListParams) => storeClustersApi.exportExcel(params),
}
