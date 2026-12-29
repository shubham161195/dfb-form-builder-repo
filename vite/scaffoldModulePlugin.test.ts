import { describe, expect, it } from 'vitest'
import { resolveModuleRoute } from './scaffoldModulePlugin'

describe('resolveModuleRoute', () => {
  it('uses the configured route when it differs from the generated module name', () => {
    expect(resolveModuleRoute('comprehensiveInputTestOne', '/admin/qa-input-test-ones'))
      .toBe('/admin/qa-input-test-ones')
  })

  it('preserves the generated route when no module URL is configured', () => {
    expect(resolveModuleRoute('comprehensiveInputTestOne')).toBe('/admin/comprehensive-input-test-ones')
  })

  it('normalizes a trailing slash on the configured route', () => {
    expect(resolveModuleRoute('comprehensiveInputTestOne', '/admin/qa-input-test-ones/'))
      .toBe('/admin/qa-input-test-ones')
  })
})
