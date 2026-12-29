import { stockOrdersApi } from '@/features/stock-orders/api/stockOrdersApi'
import type { CreateStockOrderInput, UpdateStockOrderInput, StockOrdersListParams } from '@/features/stock-orders/types'

export const stockOrderService = {
  list: (params: StockOrdersListParams) => stockOrdersApi.list(params),
  activeList: (params: StockOrdersListParams) => stockOrdersApi.activeList(params),
  getById: (id: string) => stockOrdersApi.getById(id),
  create: (input: CreateStockOrderInput) => stockOrdersApi.create(input),
  update: (input: UpdateStockOrderInput) => stockOrdersApi.update(input),
  remove: (id: string) => stockOrdersApi.remove(id),
  downloadImportTemplate: (format: 'csv' | 'xlsx') => stockOrdersApi.downloadImportTemplate(format),
  importFile: (file: File) => stockOrdersApi.importFile(file),
  exportExcel: (params: StockOrdersListParams) => stockOrdersApi.exportExcel(params),
}
