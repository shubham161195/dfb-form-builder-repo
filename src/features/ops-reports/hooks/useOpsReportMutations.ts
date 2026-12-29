import { useMutation, useQueryClient } from '@tanstack/react-query'
import { opsReportService } from '@/features/ops-reports/services/opsReportService'
import { opsReportsKeys } from '@/features/ops-reports/hooks/opsReportsKeys'
import { notificationService } from '@/services/notificationService'
import type {
  CreateOpsReportInput,
  UpdateOpsReportInput,
  OpsReport,
  OpsReportsListParams,
  OpsReportsListResult,
} from '@/features/ops-reports/types'

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

export function useCreateOpsReportMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateOpsReportInput) => opsReportService.create(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: opsReportsKeys.lists() })
      notificationService.success('Ops Report created successfully')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to create ops report'))
    },
  })
}

export function useUpdateOpsReportMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: UpdateOpsReportInput) => opsReportService.update(input),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: opsReportsKeys.detail(input.id) })
      const previousOpsReport = queryClient.getQueryData<OpsReport>(opsReportsKeys.detail(input.id))

      if (previousOpsReport) {
        queryClient.setQueryData<OpsReport>(opsReportsKeys.detail(input.id), { ...previousOpsReport, ...input })
      }

      queryClient.setQueriesData<OpsReportsListResult>({ queryKey: opsReportsKeys.lists() }, (current) => {
        if (!current) {
          return current
        }
        return { ...current, data: current.data.map((record) => (record.id === input.id ? { ...record, ...input } : record)) }
      })

      return { previousOpsReport }
    },
    onError: (error, input, context) => {
      if (context?.previousOpsReport) {
        queryClient.setQueryData(opsReportsKeys.detail(input.id), context.previousOpsReport)
      }
      void queryClient.invalidateQueries({ queryKey: opsReportsKeys.lists() })
      notificationService.error(errorMessage(error, 'Unable to update ops report'))
    },
    onSuccess: (updatedOpsReport) => {
      queryClient.setQueryData(opsReportsKeys.detail(updatedOpsReport.id), updatedOpsReport)
      notificationService.success('Ops Report updated successfully')
    },
    onSettled: (_data, _error, input) => {
      void queryClient.invalidateQueries({ queryKey: opsReportsKeys.detail(input.id) })
      void queryClient.invalidateQueries({ queryKey: opsReportsKeys.lists() })
    },
  })
}

export function useDeleteOpsReportMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => opsReportService.remove(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: opsReportsKeys.lists() })
      notificationService.success('Ops Report deleted successfully')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to delete ops report'))
    },
  })
}

// No shared file-download utility in the repo yet — a plain temporary <a> with an object URL is
// the standard way to trigger a browser download from an in-memory blob (see
// role-permissions/hooks/useExportRolePermissionsExcel.ts for the same pattern).
function downloadOpsReportBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export function useDownloadOpsReportsImportTemplateMutation() {
  return useMutation({
    mutationFn: async (format: 'csv' | 'xlsx') => {
      const blob = await opsReportService.downloadImportTemplate(format)
      downloadOpsReportBlob(blob, `ops-reports-import-template.${format}`)
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to download the import template'))
    },
  })
}

// A row failing validation doesn't fail the whole request (see ImportSummary.errors) — onError
// here only fires for a request-level rejection (bad file, too large, no permission, ...).
export function useImportOpsReportMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (file: File) => opsReportService.importFile(file),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: opsReportsKeys.lists() })
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to import ops reports'))
    },
  })
}

export function useExportOpsReportsExcel() {
  return useMutation({
    mutationFn: async (params: OpsReportsListParams) => {
      const blob = await opsReportService.exportExcel(params)
      downloadOpsReportBlob(blob, 'ops-reports.xlsx')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to export ops reports'))
    },
  })
}
