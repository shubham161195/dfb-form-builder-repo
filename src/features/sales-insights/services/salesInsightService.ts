import { salesInsightsApi } from '@/features/sales-insights/api/salesInsightsApi'
import type { CreateSalesInsightInput, UpdateSalesInsightInput, SalesInsightsListParams } from '@/features/sales-insights/types'

export const salesInsightService = {
  list: (params: SalesInsightsListParams) => salesInsightsApi.list(params),
  activeList: (params: SalesInsightsListParams) => salesInsightsApi.activeList(params),
  getById: (id: string) => salesInsightsApi.getById(id),
  create: (input: CreateSalesInsightInput) => salesInsightsApi.create(input),
  update: (input: UpdateSalesInsightInput) => salesInsightsApi.update(input),
  remove: (id: string) => salesInsightsApi.remove(id),
  downloadImportTemplate: (format: 'csv' | 'xlsx') => salesInsightsApi.downloadImportTemplate(format),
  importFile: (file: File) => salesInsightsApi.importFile(file),
  exportExcel: (params: SalesInsightsListParams) => salesInsightsApi.exportExcel(params),
}
