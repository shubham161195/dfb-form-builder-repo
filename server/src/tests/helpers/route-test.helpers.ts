/**
 * Factory for standard CRUD route test mocks
 */
export function createCrudRouteControllerMock(extraMethods: Record<string, jest.Mock> = {}) {
  return {
    __esModule: true,
    default: {
      create: jest.fn(),
      findAll: jest.fn(),
      findById: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      approveApproval: jest.fn(),
      rejectApproval: jest.fn(),
      ...extraMethods,
    },
  };
}

export const routeMiddlewareMocks = {
  auth: {
    authenticate: (_req: unknown, _res: unknown, next: () => void) => next(),
    requirePermission: () => (_req: unknown, _res: unknown, next: () => void) => next(),
    attachPermissions: () => (_req: unknown, _res: unknown, next: () => void) => next(),
  },
  validateRequest: {
    validateRequest: () => (_req: unknown, _res: unknown, next: () => void) => next(),
  },
};

export const okRouteHandler = (_req: unknown, res: any) => res.status(200).json({ success: true });
