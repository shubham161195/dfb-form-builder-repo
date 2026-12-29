import { useQuery } from '@tanstack/react-query'
import { storeStaffAccountService } from '@/features/store-staff-accounts/services/storeStaffAccountService'
import { storeStaffAccountsKeys } from '@/features/store-staff-accounts/hooks/storeStaffAccountsKeys'

export function useStoreStaffAccountQuery(id: string | undefined) {
  return useQuery({
    queryKey: storeStaffAccountsKeys.detail(id ?? ''),
    queryFn: () => storeStaffAccountService.getById(id as string),
    enabled: Boolean(id),
  })
}
