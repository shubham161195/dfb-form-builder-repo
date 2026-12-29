import { useQuery } from '@tanstack/react-query'
import { demoFormTestingService } from '@/features/demo-form-testings/services/demoFormTestingService'
import { demoFormTestingsKeys } from '@/features/demo-form-testings/hooks/demoFormTestingsKeys'

export function useDemoFormTestingQuery(id: string | undefined) {
  return useQuery({
    queryKey: demoFormTestingsKeys.detail(id ?? ''),
    queryFn: () => demoFormTestingService.getById(id as string),
    enabled: Boolean(id),
  })
}
