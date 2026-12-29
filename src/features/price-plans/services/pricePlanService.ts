import { pricePlansApi } from '@/features/price-plans/api/pricePlansApi'
import type { CreatePricePlanInput, UpdatePricePlanInput, PricePlansListParams } from '@/features/price-plans/types'

export const pricePlanService = {
  list: (params: PricePlansListParams) => pricePlansApi.list(params),
  activeList: (params: PricePlansListParams) => pricePlansApi.activeList(params),
  getById: (id: string) => pricePlansApi.getById(id),
  create: (input: CreatePricePlanInput) => pricePlansApi.create(input),
  update: (input: UpdatePricePlanInput) => pricePlansApi.update(input),
  remove: (id: string) => pricePlansApi.remove(id),
  downloadImportTemplate: (format: 'csv' | 'xlsx') => pricePlansApi.downloadImportTemplate(format),
  importFile: (file: File) => pricePlansApi.importFile(file),
  exportExcel: (params: PricePlansListParams) => pricePlansApi.exportExcel(params),
}
