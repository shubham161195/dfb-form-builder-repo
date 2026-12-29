import { useMutation } from '@tanstack/react-query'
import { loginHistoryService } from '@/features/login-histories/services/loginHistoryService'
import { notificationService } from '@/services/notificationService'
import type {
  LoginHistoriesListParams,
} from '@/features/login-histories/types'

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

// No shared file-download utility in the repo yet — a plain temporary <a> with an object URL is
// the standard way to trigger a browser download from an in-memory blob (see
// role-permissions/hooks/useExportRolePermissionsExcel.ts for the same pattern).
function downloadLoginHistoryBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export function useExportLoginHistoriesExcel() {
  return useMutation({
    mutationFn: async (params: LoginHistoriesListParams) => {
      const blob = await loginHistoryService.exportExcel(params)
      downloadLoginHistoryBlob(blob, 'login-histories.xlsx')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to export login histories'))
    },
  })
}
