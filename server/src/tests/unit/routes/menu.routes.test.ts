import express from 'express';
import request from 'supertest';

jest.mock('@controllers/menu.controller', () => ({
  __esModule: true,
  default: {
    create: jest.fn(),
    findAll: jest.fn(),
    findById: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    findMenuTree: jest.fn(),
    reorderMenus: jest.fn(),
    exportExcel: jest.fn(),
    findAllActive: jest.fn(),
    findChildren: jest.fn(),
    findByRoute: jest.fn(),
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

import router from '@routes/menu.routes';
import menuController from '@controllers/menu.controller';
import { buildEncryptedQuery } from '../../helpers/custom-crypto.helper';

describe('Menu routes', () => {
  const app = express();
  app.use(express.json());
  app.use('/menus', router);

  beforeEach(() => jest.clearAllMocks());

  const ok = (_req: unknown, res: any) => res.status(200).json({ success: true });

  it('GET / should call findAll', async () => {
    (menuController.findAll as jest.Mock).mockImplementation(ok);
    const query = buildEncryptedQuery({ page: 1, limit: 10 });
    await request(app).get('/menus/').query(query);
    expect(menuController.findAll).toHaveBeenCalled();
  });

  it('GET /tree should call findMenuTree', async () => {
    (menuController.findMenuTree as jest.Mock).mockImplementation(ok);
    const query = buildEncryptedQuery({ active_only: true });
    await request(app).get('/menus/tree').query(query);
    expect(menuController.findMenuTree).toHaveBeenCalled();
  });
});
