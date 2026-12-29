import { useQuery } from '@tanstack/react-query'
import { shiftRosterService } from '@/features/shift-rosters/services/shiftRosterService'
import { shiftRostersKeys } from '@/features/shift-rosters/hooks/shiftRostersKeys'

export function useShiftRosterQuery(id: string | undefined) {
  return useQuery({
    queryKey: shiftRostersKeys.detail(id ?? ''),
    queryFn: () => shiftRosterService.getById(id as string),
    enabled: Boolean(id),
  })
}
