import { vendorMastersApi } from '@/features/vendor-masters/api/vendorMastersApi'
import type { CreateVendorMasterInput, UpdateVendorMasterInput, VendorMastersListParams } from '@/features/vendor-masters/types'

export const vendorMasterService = {
  list: (params: VendorMastersListParams) => vendorMastersApi.list(params),
  activeList: (params: VendorMastersListParams) => vendorMastersApi.activeList(params),
  getById: (id: string) => vendorMastersApi.getById(id),
  create: (input: CreateVendorMasterInput) => vendorMastersApi.create(input),
  update: (input: UpdateVendorMasterInput) => vendorMastersApi.update(input),
  remove: (id: string) => vendorMastersApi.remove(id),
  downloadImportTemplate: (format: 'csv' | 'xlsx') => vendorMastersApi.downloadImportTemplate(format),
  importFile: (file: File) => vendorMastersApi.importFile(file),
  approve: (requestId: number | string, comment?: string) => vendorMastersApi.approve(requestId, comment),
  reject: (requestId: number | string, comment?: string) => vendorMastersApi.reject(requestId, comment),
  exportExcel: (params: VendorMastersListParams) => vendorMastersApi.exportExcel(params),
}
