import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { demoFormTestingService } from '@/features/demo-form-testings/services/demoFormTestingService'
import { demoFormTestingsKeys } from '@/features/demo-form-testings/hooks/demoFormTestingsKeys'
import type { DemoFormTestingsListParams } from '@/features/demo-form-testings/types'

export function useDemoFormTestingsQuery(params: DemoFormTestingsListParams) {
  return useQuery({
    queryKey: demoFormTestingsKeys.list(params),
    queryFn: () => demoFormTestingService.list(params),
    placeholderData: keepPreviousData,
  })
}
