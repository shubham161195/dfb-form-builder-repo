import { useMutation, useQueryClient } from '@tanstack/react-query'
import { storeClusterService } from '@/features/store-clusters/services/storeClusterService'
import { storeClustersKeys } from '@/features/store-clusters/hooks/storeClustersKeys'
import { notificationService } from '@/services/notificationService'
import type {
  CreateStoreClusterInput,
  UpdateStoreClusterInput,
  StoreCluster,
  StoreClustersListParams,
  StoreClustersListResult,
} from '@/features/store-clusters/types'

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

export function useCreateStoreClusterMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateStoreClusterInput) => storeClusterService.create(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: storeClustersKeys.lists() })
      notificationService.success('Store Cluster created successfully')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to create store cluster'))
    },
  })
}

export function useUpdateStoreClusterMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: UpdateStoreClusterInput) => storeClusterService.update(input),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: storeClustersKeys.detail(input.id) })
      const previousStoreCluster = queryClient.getQueryData<StoreCluster>(storeClustersKeys.detail(input.id))

      if (previousStoreCluster) {
        queryClient.setQueryData<StoreCluster>(storeClustersKeys.detail(input.id), { ...previousStoreCluster, ...input })
      }

      queryClient.setQueriesData<StoreClustersListResult>({ queryKey: storeClustersKeys.lists() }, (current) => {
        if (!current) {
          return current
        }
        return { ...current, data: current.data.map((record) => (record.id === input.id ? { ...record, ...input } : record)) }
      })

      return { previousStoreCluster }
    },
    onError: (error, input, context) => {
      if (context?.previousStoreCluster) {
        queryClient.setQueryData(storeClustersKeys.detail(input.id), context.previousStoreCluster)
      }
      void queryClient.invalidateQueries({ queryKey: storeClustersKeys.lists() })
      notificationService.error(errorMessage(error, 'Unable to update store cluster'))
    },
    onSuccess: (updatedStoreCluster) => {
      queryClient.setQueryData(storeClustersKeys.detail(updatedStoreCluster.id), updatedStoreCluster)
      notificationService.success('Store Cluster updated successfully')
    },
    onSettled: (_data, _error, input) => {
      void queryClient.invalidateQueries({ queryKey: storeClustersKeys.detail(input.id) })
      void queryClient.invalidateQueries({ queryKey: storeClustersKeys.lists() })
    },
  })
}

export function useDeleteStoreClusterMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => storeClusterService.remove(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: storeClustersKeys.lists() })
      notificationService.success('Store Cluster deleted successfully')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to delete store cluster'))
    },
  })
}

// No shared file-download utility in the repo yet — a plain temporary <a> with an object URL is
// the standard way to trigger a browser download from an in-memory blob (see
// role-permissions/hooks/useExportRolePermissionsExcel.ts for the same pattern).
function downloadStoreClusterBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export function useDownloadStoreClustersImportTemplateMutation() {
  return useMutation({
    mutationFn: async (format: 'csv' | 'xlsx') => {
      const blob = await storeClusterService.downloadImportTemplate(format)
      downloadStoreClusterBlob(blob, `store-clusters-import-template.${format}`)
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to download the import template'))
    },
  })
}

// A row failing validation doesn't fail the whole request (see ImportSummary.errors) — onError
// here only fires for a request-level rejection (bad file, too large, no permission, ...).
export function useImportStoreClusterMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (file: File) => storeClusterService.importFile(file),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: storeClustersKeys.lists() })
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to import store clusters'))
    },
  })
}

export function useExportStoreClustersExcel() {
  return useMutation({
    mutationFn: async (params: StoreClustersListParams) => {
      const blob = await storeClusterService.exportExcel(params)
      downloadStoreClusterBlob(blob, 'store-clusters.xlsx')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to export store clusters'))
    },
  })
}
