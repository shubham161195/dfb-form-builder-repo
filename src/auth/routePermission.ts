import type { MenuPermissionAction, MenuPermissionFlags } from '@/auth/types'
import { ROUTES } from '@/constants/routes'

const FORM_BUILDER_PREFIX = '/admin/form-builder'

export interface RoutePermissionRequirement {
  routes: string[]
  action: MenuPermissionAction
}

function normalizePath(pathname: string) {
  if (pathname.length > 1 && pathname.endsWith('/')) {
    return pathname.slice(0, -1)
  }
  return pathname
}

function actionForRemainder(remainder: string): MenuPermissionAction {
  if (remainder === '/create' || remainder.startsWith('/create/')) {
    return 'add'
  }
  if (remainder.startsWith('/edit/') || remainder.endsWith('/assign-vendor')) {
    return 'edit'
  }
  return 'view'
}

function longestMatchingRoute(pathname: string, menuRoutes: string[]) {
  return menuRoutes
    .filter((route) => route.startsWith('/admin') && route !== '/#')
    .sort((left, right) => right.length - left.length)
    .find((route) => pathname === route || pathname.startsWith(`${route}/`))
}

export function resolveRoutePermission(
  pathname: string,
  routePermissions: Record<string, MenuPermissionFlags>,
): RoutePermissionRequirement | null {
  const path = normalizePath(pathname)

  if (!path.startsWith('/admin') || path === ROUTES.login || path === ROUTES.logout) {
    return null
  }

  if (path === ROUTES.app) {
    return { routes: [ROUTES.dashboard], action: 'view' }
  }

  if (path === ROUTES.formBuilder || path.startsWith(`${FORM_BUILDER_PREFIX}/`)) {
    const childRoute = longestMatchingRoute(
      path,
      Object.keys(routePermissions).filter((route) => route.startsWith(`${FORM_BUILDER_PREFIX}/`)),
    )
    const routes = [ROUTES.formBuilder]
    if (childRoute && childRoute !== ROUTES.formBuilder) {
      routes.push(childRoute)
    }
    return { routes, action: 'view' }
  }

  const matchedRoute = longestMatchingRoute(path, Object.keys(routePermissions))
  if (!matchedRoute) {
    return { routes: [path], action: 'view' }
  }

  return {
    routes: [matchedRoute],
    action: actionForRemainder(path.slice(matchedRoute.length)),
  }
}

export function hasResolvedRoutePermission(
  requirement: RoutePermissionRequirement,
  hasRoutePermission: (route: string, action: MenuPermissionAction) => boolean,
) {
  return requirement.routes.every((route, index) => {
    const action = index === requirement.routes.length - 1 ? requirement.action : 'view'
    return hasRoutePermission(route, action)
  })
}
