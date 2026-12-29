import { productSkusApi } from '@/features/product-skus/api/productSkusApi'
import type { CreateProductSkuInput, UpdateProductSkuInput, ProductSkusListParams } from '@/features/product-skus/types'

export const productSkuService = {
  list: (params: ProductSkusListParams) => productSkusApi.list(params),
  activeList: (params: ProductSkusListParams) => productSkusApi.activeList(params),
  getById: (id: string) => productSkusApi.getById(id),
  create: (input: CreateProductSkuInput) => productSkusApi.create(input),
  update: (input: UpdateProductSkuInput) => productSkusApi.update(input),
  remove: (id: string) => productSkusApi.remove(id),
  downloadImportTemplate: (format: 'csv' | 'xlsx') => productSkusApi.downloadImportTemplate(format),
  importFile: (file: File) => productSkusApi.importFile(file),
  exportExcel: (params: ProductSkusListParams) => productSkusApi.exportExcel(params),
}
