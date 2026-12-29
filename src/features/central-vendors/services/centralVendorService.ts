import { centralVendorsApi } from '@/features/central-vendors/api/centralVendorsApi'
import type { CreateCentralVendorInput, UpdateCentralVendorInput, CentralVendorsListParams } from '@/features/central-vendors/types'

export const centralVendorService = {
  list: (params: CentralVendorsListParams) => centralVendorsApi.list(params),
  activeList: (params: CentralVendorsListParams) => centralVendorsApi.activeList(params),
  getById: (id: string) => centralVendorsApi.getById(id),
  create: (input: CreateCentralVendorInput) => centralVendorsApi.create(input),
  update: (input: UpdateCentralVendorInput) => centralVendorsApi.update(input),
  remove: (id: string) => centralVendorsApi.remove(id),
  downloadImportTemplate: (format: 'csv' | 'xlsx') => centralVendorsApi.downloadImportTemplate(format),
  importFile: (file: File) => centralVendorsApi.importFile(file),
  exportExcel: (params: CentralVendorsListParams) => centralVendorsApi.exportExcel(params),
}
