import express from 'express';
import request from 'supertest';

jest.mock('@controllers/login-history.controller', () => ({
  __esModule: true,
  default: {
    findAll: jest.fn(),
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

import router from '@routes/login-history.routes';
import loginHistoryController from '@controllers/login-history.controller';
import { buildEncryptedQuery } from '../../helpers/custom-crypto.helper';

describe('Login history routes', () => {
  const app = express();
  app.use(express.json());
  app.use('/login-history', router);

  beforeEach(() => jest.clearAllMocks());

  const ok = (_req: unknown, res: any) => res.status(200).json({ success: true });

  it('GET / should call findAll', async () => {
    (loginHistoryController.findAll as jest.Mock).mockImplementation(ok);
    const query = buildEncryptedQuery({ page: 1, per_page: 10 });
    await request(app).get('/login-history/').query(query);
    expect(loginHistoryController.findAll).toHaveBeenCalled();
  });
});
