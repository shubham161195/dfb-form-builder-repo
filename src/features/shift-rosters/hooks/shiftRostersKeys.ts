import type { ShiftRostersListParams } from '@/features/shift-rosters/types'

export const shiftRostersKeys = {
  all: ['shiftRosters'] as const,
  lists: () => [...shiftRostersKeys.all, 'list'] as const,
  list: (params: ShiftRostersListParams) => [...shiftRostersKeys.lists(), params] as const,
  activeLists: () => [...shiftRostersKeys.all, 'active-list'] as const,
  activeList: (params: ShiftRostersListParams) => [...shiftRostersKeys.activeLists(), params] as const,
  details: () => [...shiftRostersKeys.all, 'detail'] as const,
  detail: (id: string) => [...shiftRostersKeys.details(), id] as const,
}
