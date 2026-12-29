import { describe, expect, it } from 'vitest'
import { hasResolvedRoutePermission, resolveRoutePermission } from '@/auth/routePermission'
import type { MenuPermissionFlags } from '@/auth/types'

const flags = (view: boolean, extras: Partial<MenuPermissionFlags> = {}): MenuPermissionFlags => ({
  view,
  add: extras.add ?? view,
  edit: extras.edit ?? view,
  delete: extras.delete ?? view,
  export: extras.export ?? view,
  import: extras.import ?? view,
  status: extras.status ?? view,
  approval: extras.approval ?? view,
})

const permissions: Record<string, MenuPermissionFlags> = {
  '/admin/dashboard': flags(true),
  '/admin/user-management': flags(true, { add: true, edit: false }),
  '/admin/form-builder/dashboard': flags(false),
  '/admin/form-builder/input-types': flags(true),
  '/admin/login-history': flags(true),
}

describe('resolveRoutePermission', () => {
  it('requires dashboard view for the home page', () => {
    expect(resolveRoutePermission('/admin/dashboard', permissions)).toEqual({
      routes: ['/admin/dashboard'],
      action: 'view',
    })
  })

  it('maps create and edit URLs to add and edit actions', () => {
    expect(resolveRoutePermission('/admin/user-management/create', permissions)).toEqual({
      routes: ['/admin/user-management'],
      action: 'add',
    })
    expect(resolveRoutePermission('/admin/user-management/edit/12', permissions)).toEqual({
      routes: ['/admin/user-management'],
      action: 'edit',
    })
  })

  it('requires Form Builder parent view for child pages', () => {
    expect(resolveRoutePermission('/admin/form-builder/input-types', permissions)).toEqual({
      routes: ['/admin/form-builder/dashboard', '/admin/form-builder/input-types'],
      action: 'view',
    })
  })

  it('matches Login History to the configured menu route', () => {
    expect(resolveRoutePermission('/admin/login-history', permissions)).toEqual({
      routes: ['/admin/login-history'],
      action: 'view',
    })
  })
})

describe('hasResolvedRoutePermission', () => {
  it('denies a child page when the Form Builder parent is disabled', () => {
    const requirement = resolveRoutePermission('/admin/form-builder/input-types', permissions)!
    const allowed = hasResolvedRoutePermission(requirement, (route, action) =>
      Boolean(permissions[route]?.[action]),
    )
    expect(allowed).toBe(false)
  })
})
