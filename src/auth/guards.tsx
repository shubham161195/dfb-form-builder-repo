import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuthStore } from '@/auth/store'
import { usePermissionStore } from '@/auth/permissionStore'
import { hasResolvedRoutePermission, resolveRoutePermission } from '@/auth/routePermission'
import type { MenuPermissionAction } from '@/auth/types'
import { Loader } from '@/components/shared/Loader'
import { ROUTES } from '@/constants/routes'

export function ProtectedRoute() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const isHydrated = useAuthStore((state) => state.isHydrated)
  const location = useLocation()

  if (!isHydrated) {
    return <Loader fullHeight />
  }

  return isAuthenticated ? (
    <Outlet />
  ) : (
    <Navigate to={ROUTES.login} state={{ from: `${location.pathname}${location.search}` }} replace />
  )
}

// Identity/display guard only (e.g. "show this Barista-only banner"). With personas that
// span maker/checker approval flows and store/region-scoped access, prefer RoutePermissionGuard
// for anything that gates a real action.
export function RoleGuard({ role, children }: { role: string; children: React.ReactNode }) {
  const userRole = useAuthStore((state) => state.user?.role)

  if (userRole !== role) {
    return <Navigate to={ROUTES.unauthorized} replace />
  }

  return <>{children}</>
}

// Checks GET /permissions/me's action flags directly (see the note on MenuPermissionAction
// in auth/types.ts).
export function RoutePermissionGuard({
  route,
  action,
  children,
}: {
  route: string
  action: MenuPermissionAction
  children: React.ReactNode
}) {
  const hasPermission = usePermissionStore((state) => state.hasRoutePermission(route, action))

  if (!hasPermission) {
    return <Navigate to={ROUTES.unauthorized} replace />
  }

  return <>{children}</>
}

// Applied to every authenticated page after login. Resolves the current URL to the
// matching menu route and action so a missed per-page guard cannot leave a screen open.
export function AuthenticatedPermissionGuard({ children }: { children: React.ReactNode }) {
  const location = useLocation()
  const routePermissions = usePermissionStore((state) => state.routePermissions)
  const hasRoutePermission = usePermissionStore((state) => state.hasRoutePermission)
  const requirement = resolveRoutePermission(location.pathname, routePermissions)

  if (!requirement) {
    return <>{children}</>
  }

  if (!hasResolvedRoutePermission(requirement, hasRoutePermission)) {
    return <Navigate to={ROUTES.unauthorized} replace />
  }

  return <>{children}</>
}
