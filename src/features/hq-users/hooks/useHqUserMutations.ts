import { useMutation, useQueryClient } from '@tanstack/react-query'
import { hqUserService } from '@/features/hq-users/services/hqUserService'
import { hqUsersKeys } from '@/features/hq-users/hooks/hqUsersKeys'
import { notificationService } from '@/services/notificationService'
import type {
  CreateHqUserInput,
  UpdateHqUserInput,
  HqUser,
  HqUsersListParams,
  HqUsersListResult,
} from '@/features/hq-users/types'

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

export function useCreateHqUserMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateHqUserInput) => hqUserService.create(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: hqUsersKeys.lists() })
      notificationService.success('Hq User created successfully')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to create hq user'))
    },
  })
}

export function useUpdateHqUserMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: UpdateHqUserInput) => hqUserService.update(input),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: hqUsersKeys.detail(input.id) })
      const previousHqUser = queryClient.getQueryData<HqUser>(hqUsersKeys.detail(input.id))

      if (previousHqUser) {
        queryClient.setQueryData<HqUser>(hqUsersKeys.detail(input.id), { ...previousHqUser, ...input })
      }

      queryClient.setQueriesData<HqUsersListResult>({ queryKey: hqUsersKeys.lists() }, (current) => {
        if (!current) {
          return current
        }
        return { ...current, data: current.data.map((record) => (record.id === input.id ? { ...record, ...input } : record)) }
      })

      return { previousHqUser }
    },
    onError: (error, input, context) => {
      if (context?.previousHqUser) {
        queryClient.setQueryData(hqUsersKeys.detail(input.id), context.previousHqUser)
      }
      void queryClient.invalidateQueries({ queryKey: hqUsersKeys.lists() })
      notificationService.error(errorMessage(error, 'Unable to update hq user'))
    },
    onSuccess: (updatedHqUser) => {
      queryClient.setQueryData(hqUsersKeys.detail(updatedHqUser.id), updatedHqUser)
      notificationService.success('Hq User updated successfully')
    },
    onSettled: (_data, _error, input) => {
      void queryClient.invalidateQueries({ queryKey: hqUsersKeys.detail(input.id) })
      void queryClient.invalidateQueries({ queryKey: hqUsersKeys.lists() })
    },
  })
}

export function useDeleteHqUserMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => hqUserService.remove(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: hqUsersKeys.lists() })
      notificationService.success('Hq User deleted successfully')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to delete hq user'))
    },
  })
}

// No shared file-download utility in the repo yet — a plain temporary <a> with an object URL is
// the standard way to trigger a browser download from an in-memory blob (see
// role-permissions/hooks/useExportRolePermissionsExcel.ts for the same pattern).
function downloadHqUserBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export function useDownloadHqUsersImportTemplateMutation() {
  return useMutation({
    mutationFn: async (format: 'csv' | 'xlsx') => {
      const blob = await hqUserService.downloadImportTemplate(format)
      downloadHqUserBlob(blob, `hq-users-import-template.${format}`)
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to download the import template'))
    },
  })
}

// A row failing validation doesn't fail the whole request (see ImportSummary.errors) — onError
// here only fires for a request-level rejection (bad file, too large, no permission, ...).
export function useImportHqUserMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (file: File) => hqUserService.importFile(file),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: hqUsersKeys.lists() })
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to import hq users'))
    },
  })
}

export function useExportHqUsersExcel() {
  return useMutation({
    mutationFn: async (params: HqUsersListParams) => {
      const blob = await hqUserService.exportExcel(params)
      downloadHqUserBlob(blob, 'hq-users.xlsx')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to export hq users'))
    },
  })
}
