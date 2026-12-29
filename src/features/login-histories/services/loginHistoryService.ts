import { loginHistoriesApi } from '@/features/login-histories/api/loginHistoriesApi'
import type { LoginHistoriesListParams } from '@/features/login-histories/types'

export const loginHistoryService = {
  list: (params: LoginHistoriesListParams) => loginHistoriesApi.list(params),
  activeList: (params: LoginHistoriesListParams) => loginHistoriesApi.activeList(params),
  exportExcel: (params: LoginHistoriesListParams) => loginHistoriesApi.exportExcel(params),
}
