import { useQuery } from '@tanstack/react-query'
import { adminFormBuilderApi } from '../api/adminFormBuilderApi'
import { adminFormBuilderKeys } from './adminFormBuilderKeys'

export function useInputTypesQuery() {
  return useQuery({ queryKey: adminFormBuilderKeys.inputTypes(), queryFn: () => adminFormBuilderApi.listInputTypes() })
}

export function useValidationsQuery() {
  return useQuery({ queryKey: adminFormBuilderKeys.validations(), queryFn: () => adminFormBuilderApi.listValidations() })
}

export function useJsEventsQuery() {
  return useQuery({
    queryKey: adminFormBuilderKeys.jsEvents(),
    queryFn: async () => {
      try {
        return await adminFormBuilderApi.listJsEvents()
      } catch (error) {
        // A process that has not loaded the events route yet answers 404. The forms
        // page must still open; the catalog is empty until that route is available.
        const message = error instanceof Error ? error.message : ''
        if (/resource not found/i.test(message) || /\b404\b/.test(message)) return []
        throw error
      }
    },
  })
}

export function useFormsQuery() {
  return useQuery({ queryKey: adminFormBuilderKeys.forms(), queryFn: () => adminFormBuilderApi.listForms() })
}

export function useSubmissionsQuery() {
  return useQuery({ queryKey: adminFormBuilderKeys.submissions(), queryFn: () => adminFormBuilderApi.listSubmissions() })
}

export function useAuditLogsQuery() {
  return useQuery({ queryKey: adminFormBuilderKeys.auditLogs(), queryFn: () => adminFormBuilderApi.listAuditLogs() })
}