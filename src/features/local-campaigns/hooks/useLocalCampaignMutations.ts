import { useMutation, useQueryClient } from '@tanstack/react-query'
import { localCampaignService } from '@/features/local-campaigns/services/localCampaignService'
import { localCampaignsKeys } from '@/features/local-campaigns/hooks/localCampaignsKeys'
import { notificationService } from '@/services/notificationService'
import type {
  CreateLocalCampaignInput,
  UpdateLocalCampaignInput,
  LocalCampaign,
  LocalCampaignsListParams,
  LocalCampaignsListResult,
} from '@/features/local-campaigns/types'

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

export function useCreateLocalCampaignMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateLocalCampaignInput) => localCampaignService.create(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: localCampaignsKeys.lists() })
      notificationService.success('Local Campaign created successfully')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to create local campaign'))
    },
  })
}

export function useUpdateLocalCampaignMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: UpdateLocalCampaignInput) => localCampaignService.update(input),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: localCampaignsKeys.detail(input.id) })
      const previousLocalCampaign = queryClient.getQueryData<LocalCampaign>(localCampaignsKeys.detail(input.id))

      if (previousLocalCampaign) {
        queryClient.setQueryData<LocalCampaign>(localCampaignsKeys.detail(input.id), { ...previousLocalCampaign, ...input })
      }

      queryClient.setQueriesData<LocalCampaignsListResult>({ queryKey: localCampaignsKeys.lists() }, (current) => {
        if (!current) {
          return current
        }
        return { ...current, data: current.data.map((record) => (record.id === input.id ? { ...record, ...input } : record)) }
      })

      return { previousLocalCampaign }
    },
    onError: (error, input, context) => {
      if (context?.previousLocalCampaign) {
        queryClient.setQueryData(localCampaignsKeys.detail(input.id), context.previousLocalCampaign)
      }
      void queryClient.invalidateQueries({ queryKey: localCampaignsKeys.lists() })
      notificationService.error(errorMessage(error, 'Unable to update local campaign'))
    },
    onSuccess: (updatedLocalCampaign) => {
      queryClient.setQueryData(localCampaignsKeys.detail(updatedLocalCampaign.id), updatedLocalCampaign)
      notificationService.success('Local Campaign updated successfully')
    },
    onSettled: (_data, _error, input) => {
      void queryClient.invalidateQueries({ queryKey: localCampaignsKeys.detail(input.id) })
      void queryClient.invalidateQueries({ queryKey: localCampaignsKeys.lists() })
    },
  })
}

export function useDeleteLocalCampaignMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => localCampaignService.remove(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: localCampaignsKeys.lists() })
      notificationService.success('Local Campaign deleted successfully')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to delete local campaign'))
    },
  })
}

// No shared file-download utility in the repo yet — a plain temporary <a> with an object URL is
// the standard way to trigger a browser download from an in-memory blob (see
// role-permissions/hooks/useExportRolePermissionsExcel.ts for the same pattern).
function downloadLocalCampaignBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export function useDownloadLocalCampaignsImportTemplateMutation() {
  return useMutation({
    mutationFn: async (format: 'csv' | 'xlsx') => {
      const blob = await localCampaignService.downloadImportTemplate(format)
      downloadLocalCampaignBlob(blob, `local-campaigns-import-template.${format}`)
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to download the import template'))
    },
  })
}

// A row failing validation doesn't fail the whole request (see ImportSummary.errors) — onError
// here only fires for a request-level rejection (bad file, too large, no permission, ...).
export function useImportLocalCampaignMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (file: File) => localCampaignService.importFile(file),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: localCampaignsKeys.lists() })
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to import local campaigns'))
    },
  })
}

export function useExportLocalCampaignsExcel() {
  return useMutation({
    mutationFn: async (params: LocalCampaignsListParams) => {
      const blob = await localCampaignService.exportExcel(params)
      downloadLocalCampaignBlob(blob, 'local-campaigns.xlsx')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to export local campaigns'))
    },
  })
}
