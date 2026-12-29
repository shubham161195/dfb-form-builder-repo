import { useMutation, useQueryClient } from '@tanstack/react-query'
import { salesInsightService } from '@/features/sales-insights/services/salesInsightService'
import { salesInsightsKeys } from '@/features/sales-insights/hooks/salesInsightsKeys'
import { notificationService } from '@/services/notificationService'
import type {
  CreateSalesInsightInput,
  UpdateSalesInsightInput,
  SalesInsight,
  SalesInsightsListParams,
  SalesInsightsListResult,
} from '@/features/sales-insights/types'

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

export function useCreateSalesInsightMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateSalesInsightInput) => salesInsightService.create(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: salesInsightsKeys.lists() })
      notificationService.success('Sales Insight created successfully')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to create sales insight'))
    },
  })
}

export function useUpdateSalesInsightMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: UpdateSalesInsightInput) => salesInsightService.update(input),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: salesInsightsKeys.detail(input.id) })
      const previousSalesInsight = queryClient.getQueryData<SalesInsight>(salesInsightsKeys.detail(input.id))

      if (previousSalesInsight) {
        queryClient.setQueryData<SalesInsight>(salesInsightsKeys.detail(input.id), { ...previousSalesInsight, ...input })
      }

      queryClient.setQueriesData<SalesInsightsListResult>({ queryKey: salesInsightsKeys.lists() }, (current) => {
        if (!current) {
          return current
        }
        return { ...current, data: current.data.map((record) => (record.id === input.id ? { ...record, ...input } : record)) }
      })

      return { previousSalesInsight }
    },
    onError: (error, input, context) => {
      if (context?.previousSalesInsight) {
        queryClient.setQueryData(salesInsightsKeys.detail(input.id), context.previousSalesInsight)
      }
      void queryClient.invalidateQueries({ queryKey: salesInsightsKeys.lists() })
      notificationService.error(errorMessage(error, 'Unable to update sales insight'))
    },
    onSuccess: (updatedSalesInsight) => {
      queryClient.setQueryData(salesInsightsKeys.detail(updatedSalesInsight.id), updatedSalesInsight)
      notificationService.success('Sales Insight updated successfully')
    },
    onSettled: (_data, _error, input) => {
      void queryClient.invalidateQueries({ queryKey: salesInsightsKeys.detail(input.id) })
      void queryClient.invalidateQueries({ queryKey: salesInsightsKeys.lists() })
    },
  })
}

export function useDeleteSalesInsightMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => salesInsightService.remove(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: salesInsightsKeys.lists() })
      notificationService.success('Sales Insight deleted successfully')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to delete sales insight'))
    },
  })
}

// No shared file-download utility in the repo yet — a plain temporary <a> with an object URL is
// the standard way to trigger a browser download from an in-memory blob (see
// role-permissions/hooks/useExportRolePermissionsExcel.ts for the same pattern).
function downloadSalesInsightBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export function useDownloadSalesInsightsImportTemplateMutation() {
  return useMutation({
    mutationFn: async (format: 'csv' | 'xlsx') => {
      const blob = await salesInsightService.downloadImportTemplate(format)
      downloadSalesInsightBlob(blob, `sales-insights-import-template.${format}`)
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to download the import template'))
    },
  })
}

// A row failing validation doesn't fail the whole request (see ImportSummary.errors) — onError
// here only fires for a request-level rejection (bad file, too large, no permission, ...).
export function useImportSalesInsightMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (file: File) => salesInsightService.importFile(file),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: salesInsightsKeys.lists() })
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to import sales insights'))
    },
  })
}

export function useExportSalesInsightsExcel() {
  return useMutation({
    mutationFn: async (params: SalesInsightsListParams) => {
      const blob = await salesInsightService.exportExcel(params)
      downloadSalesInsightBlob(blob, 'sales-insights.xlsx')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to export sales insights'))
    },
  })
}
