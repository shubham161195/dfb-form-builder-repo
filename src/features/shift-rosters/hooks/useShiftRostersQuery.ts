import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { shiftRosterService } from '@/features/shift-rosters/services/shiftRosterService'
import { shiftRostersKeys } from '@/features/shift-rosters/hooks/shiftRostersKeys'
import type { ShiftRostersListParams } from '@/features/shift-rosters/types'

export function useShiftRostersQuery(params: ShiftRostersListParams) {
  return useQuery({
    queryKey: shiftRostersKeys.list(params),
    queryFn: () => shiftRosterService.list(params),
    placeholderData: keepPreviousData,
  })
}
