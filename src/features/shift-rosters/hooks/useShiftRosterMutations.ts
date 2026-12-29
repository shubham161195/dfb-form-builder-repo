import { useMutation, useQueryClient } from '@tanstack/react-query'
import { shiftRosterService } from '@/features/shift-rosters/services/shiftRosterService'
import { shiftRostersKeys } from '@/features/shift-rosters/hooks/shiftRostersKeys'
import { notificationService } from '@/services/notificationService'
import type {
  CreateShiftRosterInput,
  UpdateShiftRosterInput,
  ShiftRoster,
  ShiftRostersListParams,
  ShiftRostersListResult,
} from '@/features/shift-rosters/types'

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

export function useCreateShiftRosterMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateShiftRosterInput) => shiftRosterService.create(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: shiftRostersKeys.lists() })
      notificationService.success('Shift Roster created successfully')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to create shift roster'))
    },
  })
}

export function useUpdateShiftRosterMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: UpdateShiftRosterInput) => shiftRosterService.update(input),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: shiftRostersKeys.detail(input.id) })
      const previousShiftRoster = queryClient.getQueryData<ShiftRoster>(shiftRostersKeys.detail(input.id))

      if (previousShiftRoster) {
        queryClient.setQueryData<ShiftRoster>(shiftRostersKeys.detail(input.id), { ...previousShiftRoster, ...input })
      }

      queryClient.setQueriesData<ShiftRostersListResult>({ queryKey: shiftRostersKeys.lists() }, (current) => {
        if (!current) {
          return current
        }
        return { ...current, data: current.data.map((record) => (record.id === input.id ? { ...record, ...input } : record)) }
      })

      return { previousShiftRoster }
    },
    onError: (error, input, context) => {
      if (context?.previousShiftRoster) {
        queryClient.setQueryData(shiftRostersKeys.detail(input.id), context.previousShiftRoster)
      }
      void queryClient.invalidateQueries({ queryKey: shiftRostersKeys.lists() })
      notificationService.error(errorMessage(error, 'Unable to update shift roster'))
    },
    onSuccess: (updatedShiftRoster) => {
      queryClient.setQueryData(shiftRostersKeys.detail(updatedShiftRoster.id), updatedShiftRoster)
      notificationService.success('Shift Roster updated successfully')
    },
    onSettled: (_data, _error, input) => {
      void queryClient.invalidateQueries({ queryKey: shiftRostersKeys.detail(input.id) })
      void queryClient.invalidateQueries({ queryKey: shiftRostersKeys.lists() })
    },
  })
}

export function useDeleteShiftRosterMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => shiftRosterService.remove(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: shiftRostersKeys.lists() })
      notificationService.success('Shift Roster deleted successfully')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to delete shift roster'))
    },
  })
}

// No shared file-download utility in the repo yet — a plain temporary <a> with an object URL is
// the standard way to trigger a browser download from an in-memory blob (see
// role-permissions/hooks/useExportRolePermissionsExcel.ts for the same pattern).
function downloadShiftRosterBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export function useDownloadShiftRostersImportTemplateMutation() {
  return useMutation({
    mutationFn: async (format: 'csv' | 'xlsx') => {
      const blob = await shiftRosterService.downloadImportTemplate(format)
      downloadShiftRosterBlob(blob, `shift-rosters-import-template.${format}`)
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to download the import template'))
    },
  })
}

// A row failing validation doesn't fail the whole request (see ImportSummary.errors) — onError
// here only fires for a request-level rejection (bad file, too large, no permission, ...).
export function useImportShiftRosterMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (file: File) => shiftRosterService.importFile(file),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: shiftRostersKeys.lists() })
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to import shift rosters'))
    },
  })
}

export function useExportShiftRostersExcel() {
  return useMutation({
    mutationFn: async (params: ShiftRostersListParams) => {
      const blob = await shiftRosterService.exportExcel(params)
      downloadShiftRosterBlob(blob, 'shift-rosters.xlsx')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to export shift rosters'))
    },
  })
}
