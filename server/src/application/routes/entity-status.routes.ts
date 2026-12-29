import { PermissionAction, type MenuRouteValue } from '@application/constants';
import { authenticate, requirePermission } from '@middleware/auth.middleware';
import { validateRequest } from '@middleware/validateRequest';
import { Router, RequestHandler } from 'express';
import { z } from 'zod';

/**
 * Register PATCH handler for `/:id/status` on a module router.
 */
export function registerEntityStatusRoutes(
  router: Router,
  menuRoute: MenuRouteValue,
  schema: z.ZodTypeAny,
  handler: RequestHandler,
  beforeValidate: RequestHandler[] = []
): void {
  router.patch('/:id/status', ...[
    authenticate,
    requirePermission(menuRoute, PermissionAction.STATUS),
    ...beforeValidate,
    validateRequest(schema),
    handler,
  ] as RequestHandler[]);
}
