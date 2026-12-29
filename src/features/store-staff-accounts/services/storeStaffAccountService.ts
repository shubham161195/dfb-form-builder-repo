import { storeStaffAccountsApi } from '@/features/store-staff-accounts/api/storeStaffAccountsApi'
import type { CreateStoreStaffAccountInput, UpdateStoreStaffAccountInput, StoreStaffAccountsListParams } from '@/features/store-staff-accounts/types'

export const storeStaffAccountService = {
  list: (params: StoreStaffAccountsListParams) => storeStaffAccountsApi.list(params),
  activeList: (params: StoreStaffAccountsListParams) => storeStaffAccountsApi.activeList(params),
  getById: (id: string) => storeStaffAccountsApi.getById(id),
  create: (input: CreateStoreStaffAccountInput) => storeStaffAccountsApi.create(input),
  update: (input: UpdateStoreStaffAccountInput) => storeStaffAccountsApi.update(input),
  remove: (id: string) => storeStaffAccountsApi.remove(id),
  downloadImportTemplate: (format: 'csv' | 'xlsx') => storeStaffAccountsApi.downloadImportTemplate(format),
  importFile: (file: File) => storeStaffAccountsApi.importFile(file),
  exportExcel: (params: StoreStaffAccountsListParams) => storeStaffAccountsApi.exportExcel(params),
}
