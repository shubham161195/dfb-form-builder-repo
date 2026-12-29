import { formBehaviorPresentation } from '@/forms/formBehavior'
import type { FormDefinition, ValidationDefinition } from './types'

export function generateFormJsonId(formName: string) {
  const slug = formName
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  return slug ? `${slug}-form` : ''
}

export function buildFormJson(form: FormDefinition, definitions: ValidationDefinition[]) {
  const formId = form.formId || generateFormJsonId(form.formName)
  const customCss = form.customCss ?? ''
  return {
    formId,
    formName: form.formName,
    seo: form.seo ?? { enabled: false, title: '', description: '', keywords: '' },
    customCss,
    presentation: formBehaviorPresentation(formId, customCss),
    version: form.version,
    status: form.status,
    fields: form.fields.map(({ id: _id, validations, showInList, events, ...field }) => ({
      ...field,
      ...(showInList === false ? { showInList: false } : {}),
      ...((events ?? []).length > 0 ? { events: events?.map((event) => ({ code: event.code, script: event.script ?? '' })) } : {}),
      validations: validations.map((validation) => {
        const customMessage = validation.message?.trim()
          || definitions.find((definition) => definition.code === validation.type)?.defaultMessage
          || ''
        return {
          type: validation.type,
          value: validation.value,
          customMessage,
          message: customMessage,
        }
      }),
    })),
  }
}

export function downloadFormJson(form: FormDefinition, definitions: ValidationDefinition[]) {
  const content = JSON.stringify(buildFormJson(form, definitions), null, 2)
  const blob = new Blob([content], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `${form.formId || 'form'}-v${form.version}.json`
  anchor.click()
  URL.revokeObjectURL(url)
}