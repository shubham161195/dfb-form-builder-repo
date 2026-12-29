import { useQuery } from '@tanstack/react-query'
import { shiftRosterService } from '@/features/shift-rosters/services/shiftRosterService'
import { shiftRostersKeys } from '@/features/shift-rosters/hooks/shiftRostersKeys'
import type { ShiftRostersListParams } from '@/features/shift-rosters/types'

// Infrastructure only — nothing in this module calls this yet. Wire it up when another module
// needs shiftRosters as a dropdown/reference-data source (see the generator README's
// "Standard module APIs" section), the same way roles/active/list exists today.
export function useShiftRostersActiveListQuery(params: ShiftRostersListParams) {
  return useQuery({
    queryKey: shiftRostersKeys.activeList(params),
    queryFn: () => shiftRosterService.activeList(params),
  })
}
