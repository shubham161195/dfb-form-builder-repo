import type { StoreStaffAccountsListParams } from '@/features/store-staff-accounts/types'

export const storeStaffAccountsKeys = {
  all: ['storeStaffAccounts'] as const,
  lists: () => [...storeStaffAccountsKeys.all, 'list'] as const,
  list: (params: StoreStaffAccountsListParams) => [...storeStaffAccountsKeys.lists(), params] as const,
  activeLists: () => [...storeStaffAccountsKeys.all, 'active-list'] as const,
  activeList: (params: StoreStaffAccountsListParams) => [...storeStaffAccountsKeys.activeLists(), params] as const,
  details: () => [...storeStaffAccountsKeys.all, 'detail'] as const,
  detail: (id: string) => [...storeStaffAccountsKeys.details(), id] as const,
}
