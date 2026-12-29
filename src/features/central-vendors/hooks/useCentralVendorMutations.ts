import { useMutation, useQueryClient } from '@tanstack/react-query'
import { centralVendorService } from '@/features/central-vendors/services/centralVendorService'
import { centralVendorsKeys } from '@/features/central-vendors/hooks/centralVendorsKeys'
import { notificationService } from '@/services/notificationService'
import type {
  CreateCentralVendorInput,
  UpdateCentralVendorInput,
  CentralVendor,
  CentralVendorsListParams,
  CentralVendorsListResult,
} from '@/features/central-vendors/types'

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

export function useCreateCentralVendorMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateCentralVendorInput) => centralVendorService.create(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: centralVendorsKeys.lists() })
      notificationService.success('Central Vendor created successfully')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to create central vendor'))
    },
  })
}

export function useUpdateCentralVendorMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: UpdateCentralVendorInput) => centralVendorService.update(input),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: centralVendorsKeys.detail(input.id) })
      const previousCentralVendor = queryClient.getQueryData<CentralVendor>(centralVendorsKeys.detail(input.id))

      if (previousCentralVendor) {
        queryClient.setQueryData<CentralVendor>(centralVendorsKeys.detail(input.id), { ...previousCentralVendor, ...input })
      }

      queryClient.setQueriesData<CentralVendorsListResult>({ queryKey: centralVendorsKeys.lists() }, (current) => {
        if (!current) {
          return current
        }
        return { ...current, data: current.data.map((record) => (record.id === input.id ? { ...record, ...input } : record)) }
      })

      return { previousCentralVendor }
    },
    onError: (error, input, context) => {
      if (context?.previousCentralVendor) {
        queryClient.setQueryData(centralVendorsKeys.detail(input.id), context.previousCentralVendor)
      }
      void queryClient.invalidateQueries({ queryKey: centralVendorsKeys.lists() })
      notificationService.error(errorMessage(error, 'Unable to update central vendor'))
    },
    onSuccess: (updatedCentralVendor) => {
      queryClient.setQueryData(centralVendorsKeys.detail(updatedCentralVendor.id), updatedCentralVendor)
      notificationService.success('Central Vendor updated successfully')
    },
    onSettled: (_data, _error, input) => {
      void queryClient.invalidateQueries({ queryKey: centralVendorsKeys.detail(input.id) })
      void queryClient.invalidateQueries({ queryKey: centralVendorsKeys.lists() })
    },
  })
}

export function useDeleteCentralVendorMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => centralVendorService.remove(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: centralVendorsKeys.lists() })
      notificationService.success('Central Vendor deleted successfully')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to delete central vendor'))
    },
  })
}

// No shared file-download utility in the repo yet — a plain temporary <a> with an object URL is
// the standard way to trigger a browser download from an in-memory blob (see
// role-permissions/hooks/useExportRolePermissionsExcel.ts for the same pattern).
function downloadCentralVendorBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export function useDownloadCentralVendorsImportTemplateMutation() {
  return useMutation({
    mutationFn: async (format: 'csv' | 'xlsx') => {
      const blob = await centralVendorService.downloadImportTemplate(format)
      downloadCentralVendorBlob(blob, `central-vendors-import-template.${format}`)
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to download the import template'))
    },
  })
}

// A row failing validation doesn't fail the whole request (see ImportSummary.errors) — onError
// here only fires for a request-level rejection (bad file, too large, no permission, ...).
export function useImportCentralVendorMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (file: File) => centralVendorService.importFile(file),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: centralVendorsKeys.lists() })
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to import central vendors'))
    },
  })
}

export function useExportCentralVendorsExcel() {
  return useMutation({
    mutationFn: async (params: CentralVendorsListParams) => {
      const blob = await centralVendorService.exportExcel(params)
      downloadCentralVendorBlob(blob, 'central-vendors.xlsx')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to export central vendors'))
    },
  })
}
