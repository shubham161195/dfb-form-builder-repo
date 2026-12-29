---
to: src/features/<%= folder %>/hooks/use<%= singular %>Mutations.ts
---
import { useMutation<%= (hasAddEdit || hasApprovals) ? ', useQueryClient' : '' %> } from '@tanstack/react-query'
import { <%= singularCamel %>Service } from '@/features/<%= folder %>/services/<%= singularCamel %>Service'
<%_ if (hasAddEdit || hasApprovals) { _%>
import { <%= pluralCamel %>Keys } from '@/features/<%= folder %>/hooks/<%= pluralCamel %>Keys'
<%_ } _%>
import { notificationService } from '@/services/notificationService'
import type {
<%_ if (hasAddEdit) { _%>
  Create<%= singular %>Input,
  Update<%= singular %>Input,
  <%= singular %>,
<%_ } _%>
  <%= plural %>ListParams,
<%_ if (hasAddEdit) { _%>
  <%= plural %>ListResult,
<%_ } _%>
} from '@/features/<%= folder %>/types'

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

<%_ if (hasAddEdit) { _%>
export function useCreate<%= singular %>Mutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: Create<%= singular %>Input) => <%= singularCamel %>Service.create(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: <%= pluralCamel %>Keys.lists() })
      notificationService.success('<%= singularHuman %> created successfully')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to create <%= singularLower %>'))
    },
  })
}

export function useUpdate<%= singular %>Mutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: Update<%= singular %>Input) => <%= singularCamel %>Service.update(input),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: <%= pluralCamel %>Keys.detail(input.id) })
      const previous<%= singular %> = queryClient.getQueryData<<%= singular %>>(<%= pluralCamel %>Keys.detail(input.id))

      if (previous<%= singular %>) {
        queryClient.setQueryData<<%= singular %>>(<%= pluralCamel %>Keys.detail(input.id), { ...previous<%= singular %>, ...input })
      }

      queryClient.setQueriesData<<%= plural %>ListResult>({ queryKey: <%= pluralCamel %>Keys.lists() }, (current) => {
        if (!current) {
          return current
        }
        return { ...current, data: current.data.map((record) => (record.id === input.id ? { ...record, ...input } : record)) }
      })

      return { previous<%= singular %> }
    },
    onError: (error, input, context) => {
      if (context?.previous<%= singular %>) {
        queryClient.setQueryData(<%= pluralCamel %>Keys.detail(input.id), context.previous<%= singular %>)
      }
      void queryClient.invalidateQueries({ queryKey: <%= pluralCamel %>Keys.lists() })
      notificationService.error(errorMessage(error, 'Unable to update <%= singularLower %>'))
    },
    onSuccess: (updated<%= singular %>) => {
      queryClient.setQueryData(<%= pluralCamel %>Keys.detail(updated<%= singular %>.id), updated<%= singular %>)
      notificationService.success('<%= singularHuman %> updated successfully')
    },
    onSettled: (_data, _error, input) => {
      void queryClient.invalidateQueries({ queryKey: <%= pluralCamel %>Keys.detail(input.id) })
      void queryClient.invalidateQueries({ queryKey: <%= pluralCamel %>Keys.lists() })
    },
  })
}

export function useDelete<%= singular %>Mutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => <%= singularCamel %>Service.remove(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: <%= pluralCamel %>Keys.lists() })
      notificationService.success('<%= singularHuman %> deleted successfully')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to delete <%= singularLower %>'))
    },
  })
}

<%_ } _%>
<%_ if (hasApprovals) { _%>
export function useApprove<%= singular %>Mutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (requestId: number | string) => <%= singularCamel %>Service.approve(requestId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: <%= pluralCamel %>Keys.lists() })
      notificationService.success('Request approved successfully')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to approve request'))
    },
  })
}

export function useReject<%= singular %>Mutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ requestId, comment }: { requestId: number | string; comment?: string }) =>
      <%= singularCamel %>Service.reject(requestId, comment),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: <%= pluralCamel %>Keys.lists() })
      notificationService.success('Request rejected successfully')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to reject request'))
    },
  })
}

<%_ } _%>
// No shared file-download utility in the repo yet — a plain temporary <a> with an object URL is
// the standard way to trigger a browser download from an in-memory blob (see
// role-permissions/hooks/useExportRolePermissionsExcel.ts for the same pattern).
function download<%= singular %>Blob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

<%_ if (hasAddEdit) { _%>
export function useDownload<%= plural %>ImportTemplateMutation() {
  return useMutation({
    mutationFn: async (format: 'csv' | 'xlsx') => {
      const blob = await <%= singularCamel %>Service.downloadImportTemplate(format)
      download<%= singular %>Blob(blob, `<%= folder %>-import-template.${format}`)
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to download the import template'))
    },
  })
}

// A row failing validation doesn't fail the whole request (see ImportSummary.errors) — onError
// here only fires for a request-level rejection (bad file, too large, no permission, ...).
export function useImport<%= singular %>Mutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (file: File) => <%= singularCamel %>Service.importFile(file),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: <%= pluralCamel %>Keys.lists() })
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to import <%= pluralLower %>'))
    },
  })
}

<%_ } _%>
export function useExport<%= plural %>Excel() {
  return useMutation({
    mutationFn: async (params: <%= plural %>ListParams) => {
      const blob = await <%= singularCamel %>Service.exportExcel(params)
      download<%= singular %>Blob(blob, '<%= folder %>.xlsx')
    },
    onError: (error) => {
      notificationService.error(errorMessage(error, 'Unable to export <%= pluralLower %>'))
    },
  })
}
