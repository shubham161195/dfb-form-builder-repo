
import express from 'express';
import request from 'supertest';

jest.mock('@controllers/form-master.controller', () => ({
  __esModule: true,
  default: {
    getForm: jest.fn(),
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

jest.mock('@middleware/encryptDecrypt.middleware', () => ({
  encryptCustomResponseBody: (_req: unknown, _res: unknown, next: () => void) => next(),
  decryptCustomRequestBody: (_req: unknown, _res: unknown, next: () => void) => next(),
  decryptCustomQueryParams: (_req: unknown, _res: unknown, next: () => void) => next(),
}));

import router from '@routes/form-master.routes';
import formMasterController from '@controllers/form-master.controller';

describe('FormMaster routes', () => {
  const app = express();
  app.use(express.json());
  app.use('/forms', router);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const ok = (
    _req: unknown,
    res: { status: (code: number) => { json: (body: unknown) => void } }
  ) => res.status(200).json({ success: true });

  it('GET / should call getForm', async () => {
    (formMasterController.getForm as jest.Mock).mockImplementation(ok);
    await request(app).get('/forms/?request_data=abc');
    expect(formMasterController.getForm).toHaveBeenCalled();
  });
});
