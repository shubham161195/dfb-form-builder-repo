import { useMutation, useQueryClient } from '@tanstack/react-query'
import { vendorMasterService } from '@/features/vendor-masters/services/vendorMasterService'
import { vendorMastersKeys } from '@/features/vendor-masters/hooks/vendorMastersKeys'
import { notificationService } from '@/services/notificationService'
import type {
  CreateVendorMasterInput,
  UpdateVendorMasterInput,
  VendorMaster,
  VendorMastersListParams,
  VendorMastersListResult,
} from '@/features/vendor-masters/types'

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

export function useCreateVendorMasterMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateVendorMasterInput) => vendorMasterService.create(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: vendorMastersKeys.lists() })
      notificationService.success('VendorMaster created successfully')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to create vendorMaster'))
    },
  })
}

export function useUpdateVendorMasterMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: UpdateVendorMasterInput) => vendorMasterService.update(input),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: vendorMastersKeys.detail(input.id) })
      const previousVendorMaster = queryClient.getQueryData<VendorMaster>(vendorMastersKeys.detail(input.id))

      if (previousVendorMaster) {
        queryClient.setQueryData<VendorMaster>(vendorMastersKeys.detail(input.id), { ...previousVendorMaster, ...input })
      }

      queryClient.setQueriesData<VendorMastersListResult>({ queryKey: vendorMastersKeys.lists() }, (current) => {
        if (!current) {
          return current
        }
        return { ...current, data: current.data.map((record) => (record.id === input.id ? { ...record, ...input } : record)) }
      })

      return { previousVendorMaster }
    },
    onError: (error, input, context) => {
      if (context?.previousVendorMaster) {
        queryClient.setQueryData(vendorMastersKeys.detail(input.id), context.previousVendorMaster)
      }
      void queryClient.invalidateQueries({ queryKey: vendorMastersKeys.lists() })
      notificationService.error(errorMessage(error, 'Unable to update vendorMaster'))
    },
    onSuccess: (updatedVendorMaster) => {
      queryClient.setQueryData(vendorMastersKeys.detail(updatedVendorMaster.id), updatedVendorMaster)
      notificationService.success('VendorMaster updated successfully')
    },
    onSettled: (_data, _error, input) => {
      void queryClient.invalidateQueries({ queryKey: vendorMastersKeys.detail(input.id) })
      void queryClient.invalidateQueries({ queryKey: vendorMastersKeys.lists() })
    },
  })
}

export function useDeleteVendorMasterMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => vendorMasterService.remove(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: vendorMastersKeys.lists() })
      notificationService.success('VendorMaster deleted successfully')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to delete vendorMaster'))
    },
  })
}

export function useApproveVendorMasterMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (requestId: number | string) => vendorMasterService.approve(requestId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: vendorMastersKeys.lists() })
      notificationService.success('Request approved successfully')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to approve request'))
    },
  })
}

export function useRejectVendorMasterMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ requestId, comment }: { requestId: number | string; comment?: string }) =>
      vendorMasterService.reject(requestId, comment),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: vendorMastersKeys.lists() })
      notificationService.success('Request rejected successfully')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to reject request'))
    },
  })
}

// No shared file-download utility in the repo yet — a plain temporary <a> with an object URL is
// the standard way to trigger a browser download from an in-memory blob (see
// role-permissions/hooks/useExportRolePermissionsExcel.ts for the same pattern).
function downloadVendorMasterBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export function useDownloadVendorMastersImportTemplateMutation() {
  return useMutation({
    mutationFn: async (format: 'csv' | 'xlsx') => {
      const blob = await vendorMasterService.downloadImportTemplate(format)
      downloadVendorMasterBlob(blob, `vendor-masters-import-template.${format}`)
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to download the import template'))
    },
  })
}

// A row failing validation doesn't fail the whole request (see ImportSummary.errors) — onError
// here only fires for a request-level rejection (bad file, too large, no permission, ...).
export function useImportVendorMasterMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (file: File) => vendorMasterService.importFile(file),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: vendorMastersKeys.lists() })
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to import vendorMasters'))
    },
  })
}

export function useExportVendorMastersExcel() {
  return useMutation({
    mutationFn: async (params: VendorMastersListParams) => {
      const blob = await vendorMasterService.exportExcel(params)
      downloadVendorMasterBlob(blob, 'vendor-masters.xlsx')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to export vendorMasters'))
    },
  })
}
