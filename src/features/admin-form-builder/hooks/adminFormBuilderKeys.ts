export const adminFormBuilderKeys = {
  all: ['admin-form-builder'] as const,
  inputTypes: () => [...adminFormBuilderKeys.all, 'input-types'] as const,
  validations: () => [...adminFormBuilderKeys.all, 'validations'] as const,
  jsEvents: () => [...adminFormBuilderKeys.all, 'js-events'] as const,
  forms: () => [...adminFormBuilderKeys.all, 'forms'] as const,
  submissions: () => [...adminFormBuilderKeys.all, 'submissions'] as const,
  auditLogs: () => [...adminFormBuilderKeys.all, 'audit-logs'] as const,
}