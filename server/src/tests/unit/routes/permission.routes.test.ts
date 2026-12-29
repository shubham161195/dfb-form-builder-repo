import express from 'express';
import request from 'supertest';

jest.mock('@controllers/permission.controller', () => ({
  __esModule: true,
  default: {
    getMyPermissions: jest.fn(),
    getRolePermissions: jest.fn(),
    updateRolePermissions: jest.fn(),
    exportExcel: jest.fn(),
  },
}));

jest.mock('@middleware/auth.middleware', () => ({
  authenticate: (_req: unknown, _res: unknown, next: () => void) => next(),
  requirePermission: () => (_req: unknown, _res: unknown, next: () => void) => next(),
  attachPermissions: () => (_req: unknown, _res: unknown, next: () => void) => next(),
}));

jest.mock('@middleware/validateRequest', () => ({
  validateRequest: () => (_req: unknown, _res: unknown, next: () => void) => next(),
}));

import router from '@routes/permission.routes';
import permissionController from '@controllers/permission.controller';
import { buildEncryptedQuery } from '../../helpers/custom-crypto.helper';

describe('Permission routes', () => {
  const app = express();
  app.use(express.json());
  app.use('/permissions', router);

  beforeEach(() => jest.clearAllMocks());

  const ok = (_req: unknown, res: any) => res.status(200).json({ success: true });

  it('GET /me should call getMyPermissions', async () => {
    (permissionController.getMyPermissions as jest.Mock).mockImplementation(ok);
    await request(app).get('/permissions/me');
    expect(permissionController.getMyPermissions).toHaveBeenCalled();
  });

  it('GET / should call getRolePermissions', async () => {
    (permissionController.getRolePermissions as jest.Mock).mockImplementation(ok);
    const query = buildEncryptedQuery({ role_id: 1 });
    await request(app).get('/permissions/').query(query);
    expect(permissionController.getRolePermissions).toHaveBeenCalled();
  });

  it('GET /export/excel should call exportExcel', async () => {
    (permissionController.exportExcel as jest.Mock).mockImplementation(ok);
    const query = buildEncryptedQuery({ role_id: 1 });
    await request(app).get('/permissions/export/excel').query(query);
    expect(permissionController.exportExcel).toHaveBeenCalled();
  });
});
