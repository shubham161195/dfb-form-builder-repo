import { useMutation, useQueryClient } from '@tanstack/react-query'
import { storeStaffAccountService } from '@/features/store-staff-accounts/services/storeStaffAccountService'
import { storeStaffAccountsKeys } from '@/features/store-staff-accounts/hooks/storeStaffAccountsKeys'
import { notificationService } from '@/services/notificationService'
import type {
  CreateStoreStaffAccountInput,
  UpdateStoreStaffAccountInput,
  StoreStaffAccount,
  StoreStaffAccountsListParams,
  StoreStaffAccountsListResult,
} from '@/features/store-staff-accounts/types'

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

export function useCreateStoreStaffAccountMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateStoreStaffAccountInput) => storeStaffAccountService.create(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: storeStaffAccountsKeys.lists() })
      notificationService.success('Store Staff Account created successfully')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to create store staff account'))
    },
  })
}

export function useUpdateStoreStaffAccountMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: UpdateStoreStaffAccountInput) => storeStaffAccountService.update(input),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: storeStaffAccountsKeys.detail(input.id) })
      const previousStoreStaffAccount = queryClient.getQueryData<StoreStaffAccount>(storeStaffAccountsKeys.detail(input.id))

      if (previousStoreStaffAccount) {
        queryClient.setQueryData<StoreStaffAccount>(storeStaffAccountsKeys.detail(input.id), { ...previousStoreStaffAccount, ...input })
      }

      queryClient.setQueriesData<StoreStaffAccountsListResult>({ queryKey: storeStaffAccountsKeys.lists() }, (current) => {
        if (!current) {
          return current
        }
        return { ...current, data: current.data.map((record) => (record.id === input.id ? { ...record, ...input } : record)) }
      })

      return { previousStoreStaffAccount }
    },
    onError: (error, input, context) => {
      if (context?.previousStoreStaffAccount) {
        queryClient.setQueryData(storeStaffAccountsKeys.detail(input.id), context.previousStoreStaffAccount)
      }
      void queryClient.invalidateQueries({ queryKey: storeStaffAccountsKeys.lists() })
      notificationService.error(errorMessage(error, 'Unable to update store staff account'))
    },
    onSuccess: (updatedStoreStaffAccount) => {
      queryClient.setQueryData(storeStaffAccountsKeys.detail(updatedStoreStaffAccount.id), updatedStoreStaffAccount)
      notificationService.success('Store Staff Account updated successfully')
    },
    onSettled: (_data, _error, input) => {
      void queryClient.invalidateQueries({ queryKey: storeStaffAccountsKeys.detail(input.id) })
      void queryClient.invalidateQueries({ queryKey: storeStaffAccountsKeys.lists() })
    },
  })
}

export function useDeleteStoreStaffAccountMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => storeStaffAccountService.remove(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: storeStaffAccountsKeys.lists() })
      notificationService.success('Store Staff Account deleted successfully')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to delete store staff account'))
    },
  })
}

// No shared file-download utility in the repo yet — a plain temporary <a> with an object URL is
// the standard way to trigger a browser download from an in-memory blob (see
// role-permissions/hooks/useExportRolePermissionsExcel.ts for the same pattern).
function downloadStoreStaffAccountBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export function useDownloadStoreStaffAccountsImportTemplateMutation() {
  return useMutation({
    mutationFn: async (format: 'csv' | 'xlsx') => {
      const blob = await storeStaffAccountService.downloadImportTemplate(format)
      downloadStoreStaffAccountBlob(blob, `store-staff-accounts-import-template.${format}`)
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to download the import template'))
    },
  })
}

// A row failing validation doesn't fail the whole request (see ImportSummary.errors) — onError
// here only fires for a request-level rejection (bad file, too large, no permission, ...).
export function useImportStoreStaffAccountMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (file: File) => storeStaffAccountService.importFile(file),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: storeStaffAccountsKeys.lists() })
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to import store staff accounts'))
    },
  })
}

export function useExportStoreStaffAccountsExcel() {
  return useMutation({
    mutationFn: async (params: StoreStaffAccountsListParams) => {
      const blob = await storeStaffAccountService.exportExcel(params)
      downloadStoreStaffAccountBlob(blob, 'store-staff-accounts.xlsx')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to export store staff accounts'))
    },
  })
}
