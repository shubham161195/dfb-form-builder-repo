import express from 'express';
import request from 'supertest';

jest.mock('@controllers/user.controller', () => ({
  __esModule: true,
  default: {
    create: jest.fn(),
    findAll: jest.fn(),
    findById: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    findAllActive: jest.fn(),
    approveApproval: jest.fn(),
    rejectApproval: jest.fn(),
    updateStatus: jest.fn(),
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

import router from '@routes/user.routes';
import userController from '@controllers/user.controller';
import { buildEncryptedQuery } from '../../helpers/custom-crypto.helper';

describe('User routes', () => {
  const app = express();
  app.use(express.json());
  app.use('/users', router);

  beforeEach(() => jest.clearAllMocks());

  const ok = (_req: unknown, res: any) => res.status(200).json({ success: true });

  it('GET / should call findAll', async () => {
    (userController.findAll as jest.Mock).mockImplementation(ok);
    const query = buildEncryptedQuery({ page: 1, limit: 10 });
    await request(app).get('/users/').query(query);
    expect(userController.findAll).toHaveBeenCalled();
  });

  it('GET /export/excel should call exportExcel', async () => {
    (userController.exportExcel as jest.Mock).mockImplementation(ok);
    const query = buildEncryptedQuery({ sort_by: 'name', sort_order: 'ASC' });
    await request(app).get('/users/export/excel').query(query);
    expect(userController.exportExcel).toHaveBeenCalled();
  });

  it('GET /:id should call findById', async () => {
    (userController.findById as jest.Mock).mockImplementation(ok);
    await request(app).get('/users/1');
    expect(userController.findById).toHaveBeenCalled();
  });
});
