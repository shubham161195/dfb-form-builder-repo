import { describe, expect, it } from 'vitest'
import { bindFormBehavior, formScopeClass, scopeFormCss } from './formBehavior'

describe('form behavior', () => {
  it('prefixes selectors with the form scope class', () => {
    const css = scopeFormCss('input { color: navy; } @media (max-width: 400px) { .title { margin: 0; } }', formScopeClass('contact-form'))
    expect(css).toContain('.df-form-contact-form input')
    expect(css).toContain('.df-form-contact-form .title')
    expect(scopeFormCss('@import "https://evil.example/a.css";', 'df-form-x')).toBe('')
  })

  it('runs a field script only for events inside the form root', () => {
    document.body.innerHTML = `
      <div id="outside"><input id="outside-input" /></div>
      <div id="form" data-df-form="contact">
        <div data-field-id="email"><input id="email" value="ada" /></div>
      </div>
    `
    const form = document.getElementById('form') as HTMLElement
    const input = document.getElementById('email') as HTMLInputElement
    const unbind = bindFormBehavior(form, [{
      fieldId: 'email',
      events: [{ code: 'onChange', script: 'field.setAttribute("data-ran", value)' }],
    }])
    input.dispatchEvent(new Event('input', { bubbles: true }))
    expect(input.getAttribute('data-ran')).toBe('ada')
    input.setAttribute('data-ran', '')
    input.dispatchEvent(new Event('change', { bubbles: true }))
    expect(input.getAttribute('data-ran')).toBe('ada')
    document.getElementById('outside-input')?.dispatchEvent(new Event('change', { bubbles: true }))
    expect(input.getAttribute('data-ran')).toBe('ada')
    unbind()
    input.setAttribute('data-ran', '')
    input.dispatchEvent(new Event('change', { bubbles: true }))
    expect(input.getAttribute('data-ran')).toBe('')
  })
})
