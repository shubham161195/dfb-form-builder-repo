import { useMutation, useQueryClient } from '@tanstack/react-query'
import { qaComprehensiveFieldCoverage20261105Service } from '@/features/qa-comprehensive-field-coverage20261105s/services/qaComprehensiveFieldCoverage20261105Service'
import { qaComprehensiveFieldCoverage20261105sKeys } from '@/features/qa-comprehensive-field-coverage20261105s/hooks/qaComprehensiveFieldCoverage20261105sKeys'
import { notificationService } from '@/services/notificationService'
import type {
  CreateQaComprehensiveFieldCoverage20261105Input,
  UpdateQaComprehensiveFieldCoverage20261105Input,
  QaComprehensiveFieldCoverage20261105,
  QaComprehensiveFieldCoverage20261105sListParams,
  QaComprehensiveFieldCoverage20261105sListResult,
} from '@/features/qa-comprehensive-field-coverage20261105s/types'

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

/** Approval-only responses omit form fields like `full_name`; don't treat them as entity records. */
function isFullEntityRecord(value: QaComprehensiveFieldCoverage20261105): boolean {
  const record = value as unknown as Record<string, unknown>
  return typeof record.full_name === 'string' && typeof record.contact_method === 'string'
}

export function useCreateQaComprehensiveFieldCoverage20261105Mutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateQaComprehensiveFieldCoverage20261105Input) => qaComprehensiveFieldCoverage20261105Service.create(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: qaComprehensiveFieldCoverage20261105sKeys.lists() })
      notificationService.success('Qa Comprehensive Field Coverage20261105 created successfully')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to create qa comprehensive field coverage20261105'))
    },
  })
}

export function useUpdateQaComprehensiveFieldCoverage20261105Mutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: UpdateQaComprehensiveFieldCoverage20261105Input) => qaComprehensiveFieldCoverage20261105Service.update(input),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: qaComprehensiveFieldCoverage20261105sKeys.detail(input.id) })
      const previousQaComprehensiveFieldCoverage20261105 = queryClient.getQueryData<QaComprehensiveFieldCoverage20261105>(qaComprehensiveFieldCoverage20261105sKeys.detail(input.id))

      if (previousQaComprehensiveFieldCoverage20261105) {
        queryClient.setQueryData<QaComprehensiveFieldCoverage20261105>(qaComprehensiveFieldCoverage20261105sKeys.detail(input.id), { ...previousQaComprehensiveFieldCoverage20261105, ...input })
      }

      queryClient.setQueriesData<QaComprehensiveFieldCoverage20261105sListResult>({ queryKey: qaComprehensiveFieldCoverage20261105sKeys.lists() }, (current) => {
        if (!current) {
          return current
        }
        return { ...current, data: current.data.map((record) => (record.id === input.id ? { ...record, ...input } : record)) }
      })

      return { previousQaComprehensiveFieldCoverage20261105 }
    },
    onError: (error, input, context) => {
      if (context?.previousQaComprehensiveFieldCoverage20261105) {
        queryClient.setQueryData(qaComprehensiveFieldCoverage20261105sKeys.detail(input.id), context.previousQaComprehensiveFieldCoverage20261105)
      }
      void queryClient.invalidateQueries({ queryKey: qaComprehensiveFieldCoverage20261105sKeys.lists() })
      notificationService.error(errorMessage(error, 'Unable to update qa comprehensive field coverage20261105'))
    },
    onSuccess: (updatedQaComprehensiveFieldCoverage20261105) => {
      if (isFullEntityRecord(updatedQaComprehensiveFieldCoverage20261105)) {
        queryClient.setQueryData(qaComprehensiveFieldCoverage20261105sKeys.detail(updatedQaComprehensiveFieldCoverage20261105.id), updatedQaComprehensiveFieldCoverage20261105)
      }
      notificationService.success('Qa Comprehensive Field Coverage20261105 updated successfully')
    },
    onSettled: (_data, _error, input) => {
      void queryClient.invalidateQueries({ queryKey: qaComprehensiveFieldCoverage20261105sKeys.detail(input.id) })
      void queryClient.invalidateQueries({ queryKey: qaComprehensiveFieldCoverage20261105sKeys.lists() })
    },
  })
}

export function useDeleteQaComprehensiveFieldCoverage20261105Mutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => qaComprehensiveFieldCoverage20261105Service.remove(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: qaComprehensiveFieldCoverage20261105sKeys.lists() })
      notificationService.success('Qa Comprehensive Field Coverage20261105 deleted successfully')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to delete qa comprehensive field coverage20261105'))
    },
  })
}

// No shared file-download utility in the repo yet — a plain temporary <a> with an object URL is
// the standard way to trigger a browser download from an in-memory blob (see
// role-permissions/hooks/useExportRolePermissionsExcel.ts for the same pattern).
function downloadQaComprehensiveFieldCoverage20261105Blob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export function useDownloadQaComprehensiveFieldCoverage20261105sImportTemplateMutation() {
  return useMutation({
    mutationFn: async (format: 'csv' | 'xlsx') => {
      const blob = await qaComprehensiveFieldCoverage20261105Service.downloadImportTemplate(format)
      downloadQaComprehensiveFieldCoverage20261105Blob(blob, `qa-comprehensive-field-coverage20261105s-import-template.${format}`)
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to download the import template'))
    },
  })
}

// A row failing validation doesn't fail the whole request (see ImportSummary.errors) — onError
// here only fires for a request-level rejection (bad file, too large, no permission, ...).
export function useImportQaComprehensiveFieldCoverage20261105Mutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (file: File) => qaComprehensiveFieldCoverage20261105Service.importFile(file),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: qaComprehensiveFieldCoverage20261105sKeys.lists() })
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to import qa comprehensive field coverage20261105s'))
    },
  })
}

export function useExportQaComprehensiveFieldCoverage20261105sExcel() {
  return useMutation({
    mutationFn: async (params: QaComprehensiveFieldCoverage20261105sListParams) => {
      const blob = await qaComprehensiveFieldCoverage20261105Service.exportExcel(params)
      downloadQaComprehensiveFieldCoverage20261105Blob(blob, 'qa-comprehensive-field-coverage20261105s.xlsx')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to export qa comprehensive field coverage20261105s'))
    },
  })
}
