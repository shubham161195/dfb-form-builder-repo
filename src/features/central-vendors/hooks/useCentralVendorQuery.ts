import { useQuery } from '@tanstack/react-query'
import { centralVendorService } from '@/features/central-vendors/services/centralVendorService'
import { centralVendorsKeys } from '@/features/central-vendors/hooks/centralVendorsKeys'

export function useCentralVendorQuery(id: string | undefined) {
  return useQuery({
    queryKey: centralVendorsKeys.detail(id ?? ''),
    queryFn: () => centralVendorService.getById(id as string),
    enabled: Boolean(id),
  })
}
