import express from 'express';
import request from 'supertest';

jest.mock('@controllers/role.controller', () => ({
  __esModule: true,
  default: {
    create: jest.fn(),
    findAll: jest.fn(),
    findById: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    findAllActive: jest.fn(),
    exportExcel: jest.fn(),
    approveApproval: jest.fn(),
    rejectApproval: jest.fn(),
    updateStatus: jest.fn(),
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

import router from '@routes/role.routes';
import roleController from '@controllers/role.controller';
import { buildEncryptedQuery } from '../../helpers/custom-crypto.helper';

describe('Role routes', () => {
  const app = express();
  app.use(express.json());
  app.use('/roles', router);

  beforeEach(() => jest.clearAllMocks());

  const ok = (_req: unknown, res: any) => res.status(200).json({ success: true });

  it('GET / should call findAll', async () => {
    (roleController.findAll as jest.Mock).mockImplementation(ok);
    const query = buildEncryptedQuery({ page: 1, limit: 10 });
    await request(app).get('/roles/').query(query);
    expect(roleController.findAll).toHaveBeenCalled();
  });

  it('GET /:id should call findById', async () => {
    (roleController.findById as jest.Mock).mockImplementation(ok);
    await request(app).get('/roles/1');
    expect(roleController.findById).toHaveBeenCalled();
  });
});
