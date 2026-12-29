import { useMutation, useQueryClient } from '@tanstack/react-query'
import { pricePlanService } from '@/features/price-plans/services/pricePlanService'
import { pricePlansKeys } from '@/features/price-plans/hooks/pricePlansKeys'
import { notificationService } from '@/services/notificationService'
import type {
  CreatePricePlanInput,
  UpdatePricePlanInput,
  PricePlan,
  PricePlansListParams,
  PricePlansListResult,
} from '@/features/price-plans/types'

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

export function useCreatePricePlanMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreatePricePlanInput) => pricePlanService.create(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: pricePlansKeys.lists() })
      notificationService.success('Price Plan created successfully')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to create price plan'))
    },
  })
}

export function useUpdatePricePlanMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: UpdatePricePlanInput) => pricePlanService.update(input),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: pricePlansKeys.detail(input.id) })
      const previousPricePlan = queryClient.getQueryData<PricePlan>(pricePlansKeys.detail(input.id))

      if (previousPricePlan) {
        queryClient.setQueryData<PricePlan>(pricePlansKeys.detail(input.id), { ...previousPricePlan, ...input })
      }

      queryClient.setQueriesData<PricePlansListResult>({ queryKey: pricePlansKeys.lists() }, (current) => {
        if (!current) {
          return current
        }
        return { ...current, data: current.data.map((record) => (record.id === input.id ? { ...record, ...input } : record)) }
      })

      return { previousPricePlan }
    },
    onError: (error, input, context) => {
      if (context?.previousPricePlan) {
        queryClient.setQueryData(pricePlansKeys.detail(input.id), context.previousPricePlan)
      }
      void queryClient.invalidateQueries({ queryKey: pricePlansKeys.lists() })
      notificationService.error(errorMessage(error, 'Unable to update price plan'))
    },
    onSuccess: (updatedPricePlan) => {
      queryClient.setQueryData(pricePlansKeys.detail(updatedPricePlan.id), updatedPricePlan)
      notificationService.success('Price Plan updated successfully')
    },
    onSettled: (_data, _error, input) => {
      void queryClient.invalidateQueries({ queryKey: pricePlansKeys.detail(input.id) })
      void queryClient.invalidateQueries({ queryKey: pricePlansKeys.lists() })
    },
  })
}

export function useDeletePricePlanMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => pricePlanService.remove(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: pricePlansKeys.lists() })
      notificationService.success('Price Plan deleted successfully')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to delete price plan'))
    },
  })
}

// No shared file-download utility in the repo yet — a plain temporary <a> with an object URL is
// the standard way to trigger a browser download from an in-memory blob (see
// role-permissions/hooks/useExportRolePermissionsExcel.ts for the same pattern).
function downloadPricePlanBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export function useDownloadPricePlansImportTemplateMutation() {
  return useMutation({
    mutationFn: async (format: 'csv' | 'xlsx') => {
      const blob = await pricePlanService.downloadImportTemplate(format)
      downloadPricePlanBlob(blob, `price-plans-import-template.${format}`)
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to download the import template'))
    },
  })
}

// A row failing validation doesn't fail the whole request (see ImportSummary.errors) — onError
// here only fires for a request-level rejection (bad file, too large, no permission, ...).
export function useImportPricePlanMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (file: File) => pricePlanService.importFile(file),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: pricePlansKeys.lists() })
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to import price plans'))
    },
  })
}

export function useExportPricePlansExcel() {
  return useMutation({
    mutationFn: async (params: PricePlansListParams) => {
      const blob = await pricePlanService.exportExcel(params)
      downloadPricePlanBlob(blob, 'price-plans.xlsx')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to export price plans'))
    },
  })
}
