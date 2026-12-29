import { useQuery } from '@tanstack/react-query'
import { demoFormTestingService } from '@/features/demo-form-testings/services/demoFormTestingService'
import { demoFormTestingsKeys } from '@/features/demo-form-testings/hooks/demoFormTestingsKeys'
import type { DemoFormTestingsListParams } from '@/features/demo-form-testings/types'

// Infrastructure only — nothing in this module calls this yet. Wire it up when another module
// needs demoFormTestings as a dropdown/reference-data source (see the generator README's
// "Standard module APIs" section), the same way roles/active/list exists today.
export function useDemoFormTestingsActiveListQuery(params: DemoFormTestingsListParams) {
  return useQuery({
    queryKey: demoFormTestingsKeys.activeList(params),
    queryFn: () => demoFormTestingService.activeList(params),
  })
}
