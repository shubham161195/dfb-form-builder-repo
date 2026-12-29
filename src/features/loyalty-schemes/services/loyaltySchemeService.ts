import { loyaltySchemesApi } from '@/features/loyalty-schemes/api/loyaltySchemesApi'
import type { CreateLoyaltySchemeInput, UpdateLoyaltySchemeInput, LoyaltySchemesListParams } from '@/features/loyalty-schemes/types'

export const loyaltySchemeService = {
  list: (params: LoyaltySchemesListParams) => loyaltySchemesApi.list(params),
  activeList: (params: LoyaltySchemesListParams) => loyaltySchemesApi.activeList(params),
  getById: (id: string) => loyaltySchemesApi.getById(id),
  create: (input: CreateLoyaltySchemeInput) => loyaltySchemesApi.create(input),
  update: (input: UpdateLoyaltySchemeInput) => loyaltySchemesApi.update(input),
  remove: (id: string) => loyaltySchemesApi.remove(id),
  downloadImportTemplate: (format: 'csv' | 'xlsx') => loyaltySchemesApi.downloadImportTemplate(format),
  importFile: (file: File) => loyaltySchemesApi.importFile(file),
  exportExcel: (params: LoyaltySchemesListParams) => loyaltySchemesApi.exportExcel(params),
}
