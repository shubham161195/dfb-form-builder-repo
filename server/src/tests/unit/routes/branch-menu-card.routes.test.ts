import express from 'express';
import request from 'supertest';

jest.mock('@controllers/branch-master.controller', () => ({
  __esModule: true,
  default: {
    findMenuCardForLoggedInUser: jest.fn(),
  },
}));

jest.mock('@middleware/auth.middleware', () => ({
  authenticate: (_req: unknown, _res: unknown, next: () => void) => next(),
}));

jest.mock('@middleware/encryptDecrypt.middleware', () => {
  const actual = jest.requireActual('@middleware/encryptDecrypt.middleware');
  return {
    ...actual,
    encryptCustomResponseBody: (_req: unknown, _res: unknown, next: () => void) => next(),
  };
});

import router from '@routes/branch-menu-card.routes';
import branchMasterController from '@controllers/branch-master.controller';

describe('Branch menu card routes', () => {
  const app = express();
  app.use(express.json());
  app.use('/branch', router);

  beforeEach(() => jest.clearAllMocks());

  const ok = (_req: unknown, res: any) => res.status(200).json({ success: true });

  it('GET /menucard should call findMenuCardForLoggedInUser', async () => {
    (branchMasterController.findMenuCardForLoggedInUser as jest.Mock).mockImplementation(ok);
    await request(app).get('/branch/menucard');
    expect(branchMasterController.findMenuCardForLoggedInUser).toHaveBeenCalled();
  });
});
