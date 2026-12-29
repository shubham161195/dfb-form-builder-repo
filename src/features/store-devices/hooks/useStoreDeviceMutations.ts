import { useMutation, useQueryClient } from '@tanstack/react-query'
import { storeDeviceService } from '@/features/store-devices/services/storeDeviceService'
import { storeDevicesKeys } from '@/features/store-devices/hooks/storeDevicesKeys'
import { notificationService } from '@/services/notificationService'
import type {
  CreateStoreDeviceInput,
  UpdateStoreDeviceInput,
  StoreDevice,
  StoreDevicesListParams,
  StoreDevicesListResult,
} from '@/features/store-devices/types'

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

export function useCreateStoreDeviceMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateStoreDeviceInput) => storeDeviceService.create(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: storeDevicesKeys.lists() })
      notificationService.success('Store Device created successfully')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to create store device'))
    },
  })
}

export function useUpdateStoreDeviceMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: UpdateStoreDeviceInput) => storeDeviceService.update(input),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: storeDevicesKeys.detail(input.id) })
      const previousStoreDevice = queryClient.getQueryData<StoreDevice>(storeDevicesKeys.detail(input.id))

      if (previousStoreDevice) {
        queryClient.setQueryData<StoreDevice>(storeDevicesKeys.detail(input.id), { ...previousStoreDevice, ...input })
      }

      queryClient.setQueriesData<StoreDevicesListResult>({ queryKey: storeDevicesKeys.lists() }, (current) => {
        if (!current) {
          return current
        }
        return { ...current, data: current.data.map((record) => (record.id === input.id ? { ...record, ...input } : record)) }
      })

      return { previousStoreDevice }
    },
    onError: (error, input, context) => {
      if (context?.previousStoreDevice) {
        queryClient.setQueryData(storeDevicesKeys.detail(input.id), context.previousStoreDevice)
      }
      void queryClient.invalidateQueries({ queryKey: storeDevicesKeys.lists() })
      notificationService.error(errorMessage(error, 'Unable to update store device'))
    },
    onSuccess: (updatedStoreDevice) => {
      queryClient.setQueryData(storeDevicesKeys.detail(updatedStoreDevice.id), updatedStoreDevice)
      notificationService.success('Store Device updated successfully')
    },
    onSettled: (_data, _error, input) => {
      void queryClient.invalidateQueries({ queryKey: storeDevicesKeys.detail(input.id) })
      void queryClient.invalidateQueries({ queryKey: storeDevicesKeys.lists() })
    },
  })
}

export function useDeleteStoreDeviceMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => storeDeviceService.remove(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: storeDevicesKeys.lists() })
      notificationService.success('Store Device deleted successfully')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to delete store device'))
    },
  })
}

// No shared file-download utility in the repo yet — a plain temporary <a> with an object URL is
// the standard way to trigger a browser download from an in-memory blob (see
// role-permissions/hooks/useExportRolePermissionsExcel.ts for the same pattern).
function downloadStoreDeviceBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export function useDownloadStoreDevicesImportTemplateMutation() {
  return useMutation({
    mutationFn: async (format: 'csv' | 'xlsx') => {
      const blob = await storeDeviceService.downloadImportTemplate(format)
      downloadStoreDeviceBlob(blob, `store-devices-import-template.${format}`)
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to download the import template'))
    },
  })
}

// A row failing validation doesn't fail the whole request (see ImportSummary.errors) — onError
// here only fires for a request-level rejection (bad file, too large, no permission, ...).
export function useImportStoreDeviceMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (file: File) => storeDeviceService.importFile(file),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: storeDevicesKeys.lists() })
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to import store devices'))
    },
  })
}

export function useExportStoreDevicesExcel() {
  return useMutation({
    mutationFn: async (params: StoreDevicesListParams) => {
      const blob = await storeDeviceService.exportExcel(params)
      downloadStoreDeviceBlob(blob, 'store-devices.xlsx')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to export store devices'))
    },
  })
}
