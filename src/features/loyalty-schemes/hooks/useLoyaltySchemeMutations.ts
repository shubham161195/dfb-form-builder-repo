import { useMutation, useQueryClient } from '@tanstack/react-query'
import { loyaltySchemeService } from '@/features/loyalty-schemes/services/loyaltySchemeService'
import { loyaltySchemesKeys } from '@/features/loyalty-schemes/hooks/loyaltySchemesKeys'
import { notificationService } from '@/services/notificationService'
import type {
  CreateLoyaltySchemeInput,
  UpdateLoyaltySchemeInput,
  LoyaltyScheme,
  LoyaltySchemesListParams,
  LoyaltySchemesListResult,
} from '@/features/loyalty-schemes/types'

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

export function useCreateLoyaltySchemeMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateLoyaltySchemeInput) => loyaltySchemeService.create(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: loyaltySchemesKeys.lists() })
      notificationService.success('Loyalty Scheme created successfully')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to create loyalty scheme'))
    },
  })
}

export function useUpdateLoyaltySchemeMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: UpdateLoyaltySchemeInput) => loyaltySchemeService.update(input),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: loyaltySchemesKeys.detail(input.id) })
      const previousLoyaltyScheme = queryClient.getQueryData<LoyaltyScheme>(loyaltySchemesKeys.detail(input.id))

      if (previousLoyaltyScheme) {
        queryClient.setQueryData<LoyaltyScheme>(loyaltySchemesKeys.detail(input.id), { ...previousLoyaltyScheme, ...input })
      }

      queryClient.setQueriesData<LoyaltySchemesListResult>({ queryKey: loyaltySchemesKeys.lists() }, (current) => {
        if (!current) {
          return current
        }
        return { ...current, data: current.data.map((record) => (record.id === input.id ? { ...record, ...input } : record)) }
      })

      return { previousLoyaltyScheme }
    },
    onError: (error, input, context) => {
      if (context?.previousLoyaltyScheme) {
        queryClient.setQueryData(loyaltySchemesKeys.detail(input.id), context.previousLoyaltyScheme)
      }
      void queryClient.invalidateQueries({ queryKey: loyaltySchemesKeys.lists() })
      notificationService.error(errorMessage(error, 'Unable to update loyalty scheme'))
    },
    onSuccess: (updatedLoyaltyScheme) => {
      queryClient.setQueryData(loyaltySchemesKeys.detail(updatedLoyaltyScheme.id), updatedLoyaltyScheme)
      notificationService.success('Loyalty Scheme updated successfully')
    },
    onSettled: (_data, _error, input) => {
      void queryClient.invalidateQueries({ queryKey: loyaltySchemesKeys.detail(input.id) })
      void queryClient.invalidateQueries({ queryKey: loyaltySchemesKeys.lists() })
    },
  })
}

export function useDeleteLoyaltySchemeMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => loyaltySchemeService.remove(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: loyaltySchemesKeys.lists() })
      notificationService.success('Loyalty Scheme deleted successfully')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to delete loyalty scheme'))
    },
  })
}

// No shared file-download utility in the repo yet — a plain temporary <a> with an object URL is
// the standard way to trigger a browser download from an in-memory blob (see
// role-permissions/hooks/useExportRolePermissionsExcel.ts for the same pattern).
function downloadLoyaltySchemeBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export function useDownloadLoyaltySchemesImportTemplateMutation() {
  return useMutation({
    mutationFn: async (format: 'csv' | 'xlsx') => {
      const blob = await loyaltySchemeService.downloadImportTemplate(format)
      downloadLoyaltySchemeBlob(blob, `loyalty-schemes-import-template.${format}`)
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to download the import template'))
    },
  })
}

// A row failing validation doesn't fail the whole request (see ImportSummary.errors) — onError
// here only fires for a request-level rejection (bad file, too large, no permission, ...).
export function useImportLoyaltySchemeMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (file: File) => loyaltySchemeService.importFile(file),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: loyaltySchemesKeys.lists() })
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to import loyalty schemes'))
    },
  })
}

export function useExportLoyaltySchemesExcel() {
  return useMutation({
    mutationFn: async (params: LoyaltySchemesListParams) => {
      const blob = await loyaltySchemeService.exportExcel(params)
      downloadLoyaltySchemeBlob(blob, 'loyalty-schemes.xlsx')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to export loyalty schemes'))
    },
  })
}
