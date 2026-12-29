import { useMutation, useQueryClient } from '@tanstack/react-query'
import { adminFormBuilderApi } from '../api/adminFormBuilderApi'
import { adminFormBuilderKeys } from './adminFormBuilderKeys'
import { notificationService } from '@/services/notificationService'
import type { FormDefinition, InputTypeDefinition, JsEventDefinition, ValidationDefinition } from '../types'

function message(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

export function useSaveInputTypeMutation() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (item: InputTypeDefinition) => item.id ? adminFormBuilderApi.updateInputType(item) : adminFormBuilderApi.createInputType(item),
    onSuccess: async () => { await client.invalidateQueries({ queryKey: adminFormBuilderKeys.inputTypes() }); notificationService.success('Input type saved') },
    onError: (error) => notificationService.error(message(error, 'Unable to save input type')),
  })
}

export function useSetInputTypeStatusMutation() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ item, status }: { item: InputTypeDefinition; status: 'active' | 'inactive' }) => adminFormBuilderApi.setInputTypeStatus(item, status),
    onSuccess: async () => { await client.invalidateQueries({ queryKey: adminFormBuilderKeys.inputTypes() }); notificationService.success('Input type status updated') },
    onError: (error) => notificationService.error(message(error, 'Unable to update input type')),
  })
}

export function useDeleteInputTypeMutation() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => adminFormBuilderApi.deleteInputType(id),
    onSuccess: async () => { await client.invalidateQueries({ queryKey: adminFormBuilderKeys.inputTypes() }); notificationService.success('Input type deleted') },
    onError: (error) => notificationService.error(message(error, 'Unable to delete input type')),
  })
}

export function useSaveValidationMutation() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (item: ValidationDefinition) => item.id ? adminFormBuilderApi.updateValidation(item) : adminFormBuilderApi.createValidation(item),
    onSuccess: async () => { await client.invalidateQueries({ queryKey: adminFormBuilderKeys.validations() }); notificationService.success('Validation saved') },
    onError: (error) => notificationService.error(message(error, 'Unable to save validation')),
  })
}

export function useSetValidationStatusMutation() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ item, status }: { item: ValidationDefinition; status: 'active' | 'inactive' }) => adminFormBuilderApi.setValidationStatus(item, status),
    onSuccess: async () => { await client.invalidateQueries({ queryKey: adminFormBuilderKeys.validations() }); notificationService.success('Validation status updated') },
    onError: (error) => notificationService.error(message(error, 'Unable to update validation')),
  })
}

export function useDeleteValidationMutation() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => adminFormBuilderApi.deleteValidation(id),
    onSuccess: async () => { await client.invalidateQueries({ queryKey: adminFormBuilderKeys.validations() }); notificationService.success('Validation deleted') },
    onError: (error) => notificationService.error(message(error, 'Unable to delete validation')),
  })
}

export function useSaveJsEventMutation() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (item: JsEventDefinition) => item.id ? adminFormBuilderApi.updateJsEvent(item) : adminFormBuilderApi.createJsEvent(item),
    onSuccess: async () => { await client.invalidateQueries({ queryKey: adminFormBuilderKeys.jsEvents() }); notificationService.success('JavaScript event saved') },
    onError: (error) => notificationService.error(message(error, 'Unable to save JavaScript event')),
  })
}

export function useSetJsEventStatusMutation() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ item, status }: { item: JsEventDefinition; status: 'active' | 'inactive' }) => adminFormBuilderApi.setJsEventStatus(item, status),
    onSuccess: async () => { await client.invalidateQueries({ queryKey: adminFormBuilderKeys.jsEvents() }); notificationService.success('JavaScript event status updated') },
    onError: (error) => notificationService.error(message(error, 'Unable to update JavaScript event')),
  })
}

export function useDeleteJsEventMutation() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => adminFormBuilderApi.deleteJsEvent(id),
    onSuccess: async () => { await client.invalidateQueries({ queryKey: adminFormBuilderKeys.jsEvents() }); notificationService.success('JavaScript event deleted') },
    onError: (error) => notificationService.error(message(error, 'Unable to delete JavaScript event')),
  })
}

export function useSaveFormMutation() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ form, publish, supportedByType }: { form: FormDefinition; publish: boolean; supportedByType?: Record<string, string[]> }) => {
      const catalog = supportedByType ?? {}
      if (form.id) return adminFormBuilderApi.updateForm(form, catalog, publish)
      const value = { ...form, status: publish ? 'published' as const : form.status }
      return adminFormBuilderApi.createForm(value, catalog)
    },
    onSuccess: async (saved, variables) => {
      client.setQueryData<FormDefinition[]>(adminFormBuilderKeys.forms(), (current) => {
        const list = current ?? []
        const withoutPrevious = list.filter(
          (item) => item.id !== saved.id && item.id !== variables.form.id,
        )
        return [saved, ...withoutPrevious]
      })
      await Promise.all([
        client.invalidateQueries({ queryKey: adminFormBuilderKeys.forms() }),
        client.invalidateQueries({ queryKey: adminFormBuilderKeys.auditLogs() }),
        ...(variables.publish
          ? [client.invalidateQueries({ queryKey: ['dynamic-form'] })]
          : []),
      ])
      notificationService.success('Form saved')
    },
    onError: (error) => notificationService.error(message(error, 'Unable to save form')),
  })
}

export function useSetFormStatusMutation() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ formId, status }: { formId: string; status: 'active' | 'inactive' }) => adminFormBuilderApi.setFormStatus(formId, status),
    onSuccess: async () => { await client.invalidateQueries({ queryKey: adminFormBuilderKeys.forms() }); notificationService.success('Form status updated') },
    onError: (error) => notificationService.error(message(error, 'Unable to update form status')),
  })
}

export function useDeleteFormMutation() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (formId: string) => adminFormBuilderApi.deleteForm(formId),
    onSuccess: async () => {
      await Promise.all([client.invalidateQueries({ queryKey: adminFormBuilderKeys.forms() }), client.invalidateQueries({ queryKey: adminFormBuilderKeys.auditLogs() })])
      notificationService.success('Form deleted')
    },
    onError: (error) => notificationService.error(message(error, 'Unable to delete form')),
  })
}