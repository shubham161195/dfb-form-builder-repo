export const FORM_BEHAVIOR_RUNTIME = 'becafe.formBehavior.v1'

export const FORM_BEHAVIOR_ADAPTERS = [
  'html',
  'javascript',
  'react',
  'next',
  'angular',
  'php',
  'django',
  'flask',
  'spring',
  'jsp',
] as const

const UNSAFE_CSS = /<\s*\/\s*style|@import|expression\s*\(|javascript\s*:|behavior\s*:|@charset|-moz-binding|binding\s*:/i
const UNSAFE_SCRIPT = /<\s*\/\s*script|[\u0000]|eval\s*\(|new\s+Function|document\.write|javascript\s*:/i

export type FormEventBinding = {
  code: string
  script: string
}

export function formScopeClass(formId: string): string {
  const safe = formId.replace(/[^a-zA-Z0-9_-]/g, '') || 'form'
  return `df-form-${safe}`
}

export function formCssRejection(css: string): string | null {
  if (css.length > 20000) return 'Custom CSS exceeds the 20000 character limit.'
  if (UNSAFE_CSS.test(css)) return 'Custom CSS cannot include imports, expressions, or style-closing markup.'
  return null
}

export function eventScriptRejection(script: string): string | null {
  if (script.length > 8000) return 'Event script exceeds the 8000 character limit.'
  if (UNSAFE_SCRIPT.test(script)) return 'Event script cannot use eval, Function, document.write, or script-closing markup.'
  return null
}

const REACT_DOM_EVENTS: Record<string, string[]> = {
  onchange: ['input', 'change'],
  onclick: ['click'],
  ondoubleclick: ['dblclick'],
  onblur: ['blur'],
  onfocus: ['focus'],
  oninput: ['input'],
  onkeydown: ['keydown'],
  onkeyup: ['keyup'],
  onkeypress: ['keypress'],
  onmousedown: ['mousedown'],
  onmouseup: ['mouseup'],
  onmouseenter: ['mouseenter'],
  onmouseleave: ['mouseleave'],
  onsubmit: ['submit'],
  onreset: ['reset'],
  oncontextmenu: ['contextmenu'],
}

/** React event names such as `onChange` map to the DOM events that actually fire while editing. */
export function domEventNames(code: string): string[] {
  const key = code.trim().toLowerCase()
  if (REACT_DOM_EVENTS[key]) return REACT_DOM_EVENTS[key]
  const fallback = key.replace(/^on/, '')
  return fallback ? [fallback] : []
}

export function domEventName(code: string): string {
  const names = domEventNames(code)
  return names.includes('change') ? 'change' : (names[0] ?? '')
}

export function scopeFormCss(css: string, scopeClass: string): string {
  if (!css.trim() || formCssRejection(css)) return ''
  return prefixSelectors(css, `.${scopeClass}`).trim()
}

export function formBehaviorPresentation(formId: string, customCss = '') {
  const scopeClass = formScopeClass(formId)
  return {
    version: 1 as const,
    runtime: FORM_BEHAVIOR_RUNTIME,
    scopeClass,
    scopeAttribute: 'data-df-form',
    fieldAttribute: 'data-field-id',
    scopedCss: scopeFormCss(customCss, scopeClass),
    adapters: [...FORM_BEHAVIOR_ADAPTERS],
    handlerSignature: '(event, field, form, value)',
  }
}

export function bindFormBehavior(
  root: HTMLElement,
  fields: Array<{ fieldId: string; events?: FormEventBinding[] }>,
): () => void {
  const cleanups: Array<() => void> = []
  for (const field of fields) {
    for (const binding of field.events ?? []) {
      const script = binding.script ?? ''
      const types = domEventNames(binding.code)
      if (!script.trim() || types.length === 0 || eventScriptRejection(script)) continue
      for (const target of eventTargets(root, field.fieldId)) {
        const handler = (event: Event) => {
          if (!root.contains(event.target as Node)) return
          const control = event.currentTarget instanceof HTMLElement ? event.currentTarget : target
          const value = 'value' in control ? (control as HTMLInputElement).value : undefined
          try {
            const runner = new Function('event', 'field', 'form', 'value', `"use strict";\n${script}`) as (
              event: Event,
              field: HTMLElement,
              form: HTMLElement,
              value: unknown,
            ) => void
            runner(event, control, root, value)
          } catch (error) {
            console.error(`[form-behavior] ${binding.code} failed`, error)
          }
        }
        for (const type of types) {
          target.addEventListener(type, handler)
          cleanups.push(() => target.removeEventListener(type, handler))
        }
      }
    }
  }
  return () => {
    for (const cleanup of cleanups) cleanup()
  }
}

function eventTargets(root: HTMLElement, fieldId: string): HTMLElement[] {
  const host = root.querySelector(`[data-field-id="${cssEscape(fieldId)}"]`)
  if (!(host instanceof HTMLElement) || !root.contains(host)) return []
  const controls = host.querySelectorAll('input, select, textarea, button')
  if (controls.length > 0 && !host.matches('input, select, textarea, button')) {
    return Array.from(controls).filter((node): node is HTMLElement => node instanceof HTMLElement)
  }
  return [host]
}

function cssEscape(value: string): string {
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') return CSS.escape(value)
  return value.replace(/["\\]/g, '')
}

function prefixSelectors(css: string, scope: string): string {
  let result = ''
  let index = 0
  while (index < css.length) {
    if (css.startsWith('/*', index)) {
      const end = css.indexOf('*/', index + 2)
      const commentEnd = end === -1 ? css.length : end + 2
      result += css.slice(index, commentEnd)
      index = commentEnd
      continue
    }
    const open = css.indexOf('{', index)
    if (open === -1) {
      result += css.slice(index)
      break
    }
    const prelude = css.slice(index, open).trim()
    const close = findMatchingBrace(css, open)
    const body = css.slice(open + 1, close)
    const atRule = prelude.startsWith('@')
    const nests = atRule && /^@(media|supports|container|layer)\b/i.test(prelude)
    if (nests || (!atRule && body.includes('{'))) {
      result += `${prelude}{${prefixSelectors(body, scope)}}`
    } else if (atRule) {
      result += `${prelude}{${body}}`
    } else {
      const selectors = splitSelectors(prelude).map((selector) => prefixSelector(selector, scope))
      result += `${selectors.filter(Boolean).join(',')}{${body}}`
    }
    index = close + 1
  }
  return result
}

function prefixSelector(selector: string, scope: string): string {
  const trimmed = selector.trim()
  if (!trimmed || trimmed.startsWith(scope)) return trimmed
  if (trimmed === ':root' || trimmed === 'html' || trimmed === 'body') return scope
  return `${scope} ${trimmed}`
}

function splitSelectors(prelude: string): string[] {
  const parts: string[] = []
  let current = ''
  let depth = 0
  for (const char of prelude) {
    if (char === '(') depth += 1
    if (char === ')' && depth > 0) depth -= 1
    if (char === ',' && depth === 0) {
      parts.push(current)
      current = ''
      continue
    }
    current += char
  }
  if (current.trim()) parts.push(current)
  return parts
}

function findMatchingBrace(css: string, openIndex: number): number {
  let depth = 0
  let quote: string | null = null
  for (let index = openIndex; index < css.length; index += 1) {
    const char = css[index]
    if (quote) {
      if (char === '\\') {
        index += 1
        continue
      }
      if (char === quote) quote = null
      continue
    }
    if (char === '"' || char === "'") {
      quote = char
      continue
    }
    if (css.startsWith('/*', index)) {
      const end = css.indexOf('*/', index + 2)
      index = end === -1 ? css.length : end + 1
      continue
    }
    if (char === '{') depth += 1
    if (char === '}') {
      depth -= 1
      if (depth === 0) return index
    }
  }
  return css.length - 1
}
