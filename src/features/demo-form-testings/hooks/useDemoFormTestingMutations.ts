import { useMutation, useQueryClient } from '@tanstack/react-query'
import { demoFormTestingService } from '@/features/demo-form-testings/services/demoFormTestingService'
import { demoFormTestingsKeys } from '@/features/demo-form-testings/hooks/demoFormTestingsKeys'
import { notificationService } from '@/services/notificationService'
import type {
  CreateDemoFormTestingInput,
  UpdateDemoFormTestingInput,
  DemoFormTesting,
  DemoFormTestingsListParams,
  DemoFormTestingsListResult,
} from '@/features/demo-form-testings/types'

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

export function useCreateDemoFormTestingMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateDemoFormTestingInput) => demoFormTestingService.create(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: demoFormTestingsKeys.lists() })
      notificationService.success('Demo Form Testing created successfully')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to create demo form testing'))
    },
  })
}

export function useUpdateDemoFormTestingMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: UpdateDemoFormTestingInput) => demoFormTestingService.update(input),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: demoFormTestingsKeys.detail(input.id) })
      const previousDemoFormTesting = queryClient.getQueryData<DemoFormTesting>(demoFormTestingsKeys.detail(input.id))

      if (previousDemoFormTesting) {
        queryClient.setQueryData<DemoFormTesting>(demoFormTestingsKeys.detail(input.id), { ...previousDemoFormTesting, ...input })
      }

      queryClient.setQueriesData<DemoFormTestingsListResult>({ queryKey: demoFormTestingsKeys.lists() }, (current) => {
        if (!current) {
          return current
        }
        return { ...current, data: current.data.map((record) => (record.id === input.id ? { ...record, ...input } : record)) }
      })

      return { previousDemoFormTesting }
    },
    onError: (error, input, context) => {
      if (context?.previousDemoFormTesting) {
        queryClient.setQueryData(demoFormTestingsKeys.detail(input.id), context.previousDemoFormTesting)
      }
      void queryClient.invalidateQueries({ queryKey: demoFormTestingsKeys.lists() })
      notificationService.error(errorMessage(error, 'Unable to update demo form testing'))
    },
    onSuccess: (updatedDemoFormTesting) => {
      queryClient.setQueryData(demoFormTestingsKeys.detail(updatedDemoFormTesting.id), updatedDemoFormTesting)
      notificationService.success('Demo Form Testing updated successfully')
    },
    onSettled: (_data, _error, input) => {
      void queryClient.invalidateQueries({ queryKey: demoFormTestingsKeys.detail(input.id) })
      void queryClient.invalidateQueries({ queryKey: demoFormTestingsKeys.lists() })
    },
  })
}

export function useDeleteDemoFormTestingMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => demoFormTestingService.remove(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: demoFormTestingsKeys.lists() })
      notificationService.success('Demo Form Testing deleted successfully')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to delete demo form testing'))
    },
  })
}

// No shared file-download utility in the repo yet — a plain temporary <a> with an object URL is
// the standard way to trigger a browser download from an in-memory blob (see
// role-permissions/hooks/useExportRolePermissionsExcel.ts for the same pattern).
function downloadDemoFormTestingBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export function useDownloadDemoFormTestingsImportTemplateMutation() {
  return useMutation({
    mutationFn: async (format: 'csv' | 'xlsx') => {
      const blob = await demoFormTestingService.downloadImportTemplate(format)
      downloadDemoFormTestingBlob(blob, `demo-form-testings-import-template.${format}`)
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to download the import template'))
    },
  })
}

// A row failing validation doesn't fail the whole request (see ImportSummary.errors) — onError
// here only fires for a request-level rejection (bad file, too large, no permission, ...).
export function useImportDemoFormTestingMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (file: File) => demoFormTestingService.importFile(file),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: demoFormTestingsKeys.lists() })
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to import demo form testings'))
    },
  })
}

export function useExportDemoFormTestingsExcel() {
  return useMutation({
    mutationFn: async (params: DemoFormTestingsListParams) => {
      const blob = await demoFormTestingService.exportExcel(params)
      downloadDemoFormTestingBlob(blob, 'demo-form-testings.xlsx')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to export demo form testings'))
    },
  })
}
