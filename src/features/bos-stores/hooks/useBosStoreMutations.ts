import { useMutation, useQueryClient } from '@tanstack/react-query'
import { bosStoreService } from '@/features/bos-stores/services/bosStoreService'
import { bosStoresKeys } from '@/features/bos-stores/hooks/bosStoresKeys'
import { notificationService } from '@/services/notificationService'
import type {
  CreateBosStoreInput,
  UpdateBosStoreInput,
  BosStore,
  BosStoresListParams,
  BosStoresListResult,
} from '@/features/bos-stores/types'

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

export function useCreateBosStoreMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateBosStoreInput) => bosStoreService.create(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: bosStoresKeys.lists() })
      notificationService.success('Bos Store created successfully')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to create bos store'))
    },
  })
}

export function useUpdateBosStoreMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: UpdateBosStoreInput) => bosStoreService.update(input),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: bosStoresKeys.detail(input.id) })
      const previousBosStore = queryClient.getQueryData<BosStore>(bosStoresKeys.detail(input.id))

      if (previousBosStore) {
        queryClient.setQueryData<BosStore>(bosStoresKeys.detail(input.id), { ...previousBosStore, ...input })
      }

      queryClient.setQueriesData<BosStoresListResult>({ queryKey: bosStoresKeys.lists() }, (current) => {
        if (!current) {
          return current
        }
        return { ...current, data: current.data.map((record) => (record.id === input.id ? { ...record, ...input } : record)) }
      })

      return { previousBosStore }
    },
    onError: (error, input, context) => {
      if (context?.previousBosStore) {
        queryClient.setQueryData(bosStoresKeys.detail(input.id), context.previousBosStore)
      }
      void queryClient.invalidateQueries({ queryKey: bosStoresKeys.lists() })
      notificationService.error(errorMessage(error, 'Unable to update bos store'))
    },
    onSuccess: (updatedBosStore) => {
      queryClient.setQueryData(bosStoresKeys.detail(updatedBosStore.id), updatedBosStore)
      notificationService.success('Bos Store updated successfully')
    },
    onSettled: (_data, _error, input) => {
      void queryClient.invalidateQueries({ queryKey: bosStoresKeys.detail(input.id) })
      void queryClient.invalidateQueries({ queryKey: bosStoresKeys.lists() })
    },
  })
}

export function useDeleteBosStoreMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => bosStoreService.remove(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: bosStoresKeys.lists() })
      notificationService.success('Bos Store deleted successfully')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to delete bos store'))
    },
  })
}

// No shared file-download utility in the repo yet — a plain temporary <a> with an object URL is
// the standard way to trigger a browser download from an in-memory blob (see
// role-permissions/hooks/useExportRolePermissionsExcel.ts for the same pattern).
function downloadBosStoreBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export function useDownloadBosStoresImportTemplateMutation() {
  return useMutation({
    mutationFn: async (format: 'csv' | 'xlsx') => {
      const blob = await bosStoreService.downloadImportTemplate(format)
      downloadBosStoreBlob(blob, `bos-stores-import-template.${format}`)
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to download the import template'))
    },
  })
}

// A row failing validation doesn't fail the whole request (see ImportSummary.errors) — onError
// here only fires for a request-level rejection (bad file, too large, no permission, ...).
export function useImportBosStoreMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (file: File) => bosStoreService.importFile(file),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: bosStoresKeys.lists() })
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to import bos stores'))
    },
  })
}

export function useExportBosStoresExcel() {
  return useMutation({
    mutationFn: async (params: BosStoresListParams) => {
      const blob = await bosStoreService.exportExcel(params)
      downloadBosStoreBlob(blob, 'bos-stores.xlsx')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to export bos stores'))
    },
  })
}
