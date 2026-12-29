import type { SortDirection } from '@/types'


export interface LoginHistory {
  id: string
  user_id: string
  status: string
  from: string
  to: string
  created_at: string
  updated_at: string
}

export type LoginHistoriesSortField = 'user_id' | 'status' | 'from' | 'to' | 'created_at'

export interface LoginHistoriesListParams {
  page: number
  pageSize: number
  search?: string
  sortBy?: LoginHistoriesSortField
  sortDirection?: SortDirection
}

export interface LoginHistoriesListResult {
  data: LoginHistory[]
  total: number
}
