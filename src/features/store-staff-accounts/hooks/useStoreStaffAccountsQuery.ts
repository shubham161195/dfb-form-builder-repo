import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { storeStaffAccountService } from '@/features/store-staff-accounts/services/storeStaffAccountService'
import { storeStaffAccountsKeys } from '@/features/store-staff-accounts/hooks/storeStaffAccountsKeys'
import type { StoreStaffAccountsListParams } from '@/features/store-staff-accounts/types'

export function useStoreStaffAccountsQuery(params: StoreStaffAccountsListParams) {
  return useQuery({
    queryKey: storeStaffAccountsKeys.list(params),
    queryFn: () => storeStaffAccountService.list(params),
    placeholderData: keepPreviousData,
  })
}
