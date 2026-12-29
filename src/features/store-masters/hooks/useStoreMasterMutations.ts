import { useMutation, useQueryClient } from '@tanstack/react-query'
import { storeMasterService } from '@/features/store-masters/services/storeMasterService'
import { storeMastersKeys } from '@/features/store-masters/hooks/storeMastersKeys'
import { notificationService } from '@/services/notificationService'
import type {
  CreateStoreMasterInput,
  UpdateStoreMasterInput,
  StoreMaster,
  StoreMastersListParams,
  StoreMastersListResult,
} from '@/features/store-masters/types'

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

export function useCreateStoreMasterMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateStoreMasterInput) => storeMasterService.create(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: storeMastersKeys.lists() })
      notificationService.success('Store Master created successfully')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to create store master'))
    },
  })
}

export function useUpdateStoreMasterMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: UpdateStoreMasterInput) => storeMasterService.update(input),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: storeMastersKeys.detail(input.id) })
      const previousStoreMaster = queryClient.getQueryData<StoreMaster>(storeMastersKeys.detail(input.id))

      if (previousStoreMaster) {
        queryClient.setQueryData<StoreMaster>(storeMastersKeys.detail(input.id), { ...previousStoreMaster, ...input })
      }

      queryClient.setQueriesData<StoreMastersListResult>({ queryKey: storeMastersKeys.lists() }, (current) => {
        if (!current) {
          return current
        }
        return { ...current, data: current.data.map((record) => (record.id === input.id ? { ...record, ...input } : record)) }
      })

      return { previousStoreMaster }
    },
    onError: (error, input, context) => {
      if (context?.previousStoreMaster) {
        queryClient.setQueryData(storeMastersKeys.detail(input.id), context.previousStoreMaster)
      }
      void queryClient.invalidateQueries({ queryKey: storeMastersKeys.lists() })
      notificationService.error(errorMessage(error, 'Unable to update store master'))
    },
    onSuccess: (updatedStoreMaster) => {
      queryClient.setQueryData(storeMastersKeys.detail(updatedStoreMaster.id), updatedStoreMaster)
      notificationService.success('Store Master updated successfully')
    },
    onSettled: (_data, _error, input) => {
      void queryClient.invalidateQueries({ queryKey: storeMastersKeys.detail(input.id) })
      void queryClient.invalidateQueries({ queryKey: storeMastersKeys.lists() })
    },
  })
}

export function useDeleteStoreMasterMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => storeMasterService.remove(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: storeMastersKeys.lists() })
      notificationService.success('Store Master deleted successfully')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to delete store master'))
    },
  })
}

// No shared file-download utility in the repo yet — a plain temporary <a> with an object URL is
// the standard way to trigger a browser download from an in-memory blob (see
// role-permissions/hooks/useExportRolePermissionsExcel.ts for the same pattern).
function downloadStoreMasterBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export function useDownloadStoreMastersImportTemplateMutation() {
  return useMutation({
    mutationFn: async (format: 'csv' | 'xlsx') => {
      const blob = await storeMasterService.downloadImportTemplate(format)
      downloadStoreMasterBlob(blob, `store-masters-import-template.${format}`)
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to download the import template'))
    },
  })
}

// A row failing validation doesn't fail the whole request (see ImportSummary.errors) — onError
// here only fires for a request-level rejection (bad file, too large, no permission, ...).
export function useImportStoreMasterMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (file: File) => storeMasterService.importFile(file),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: storeMastersKeys.lists() })
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to import store masters'))
    },
  })
}

export function useExportStoreMastersExcel() {
  return useMutation({
    mutationFn: async (params: StoreMastersListParams) => {
      const blob = await storeMasterService.exportExcel(params)
      downloadStoreMasterBlob(blob, 'store-masters.xlsx')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to export store masters'))
    },
  })
}
