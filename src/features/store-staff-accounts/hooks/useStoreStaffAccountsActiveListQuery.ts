import { useQuery } from '@tanstack/react-query'
import { storeStaffAccountService } from '@/features/store-staff-accounts/services/storeStaffAccountService'
import { storeStaffAccountsKeys } from '@/features/store-staff-accounts/hooks/storeStaffAccountsKeys'
import type { StoreStaffAccountsListParams } from '@/features/store-staff-accounts/types'

// Infrastructure only — nothing in this module calls this yet. Wire it up when another module
// needs storeStaffAccounts as a dropdown/reference-data source (see the generator README's
// "Standard module APIs" section), the same way roles/active/list exists today.
export function useStoreStaffAccountsActiveListQuery(params: StoreStaffAccountsListParams) {
  return useQuery({
    queryKey: storeStaffAccountsKeys.activeList(params),
    queryFn: () => storeStaffAccountService.activeList(params),
  })
}
