
import express from 'express';
import request from 'supertest';

jest.mock('@controllers/state-master.controller', () => ({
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

jest.mock('@middleware/encryptDecrypt.middleware', () => ({
  encryptCustomResponseBody: (_req: unknown, _res: unknown, next: () => void) => next(),
  decryptCustomRequestBody: (_req: unknown, _res: unknown, next: () => void) => next(),
  decryptCustomQueryParams: (_req: unknown, _res: unknown, next: () => void) => next(),
}));

import router from '@routes/state-master.routes';
import stateMasterController from '@controllers/state-master.controller';

describe('StateMaster routes', () => {
  const app = express();
  app.use(express.json());
  app.use('/states', router);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const ok = (_req: unknown, res: { status: (code: number) => { json: (body: unknown) => void } }) =>
    res.status(200).json({ success: true });


  it('GET / should call findAll', async () => {
    (stateMasterController.findAll as jest.Mock).mockImplementation(ok);
    await request(app).get('/states/');
    expect(stateMasterController.findAll).toHaveBeenCalled();
  });

  it('GET /:id should call findById', async () => {
    (stateMasterController.findById as jest.Mock).mockImplementation(ok);
    await request(app).get('/states/1');
    expect(stateMasterController.findById).toHaveBeenCalled();
  });


  it('POST / should call create', async () => {
    (stateMasterController.create as jest.Mock).mockImplementation(
      (_req, res) => res.status(201).json({ success: true })
    );
    await request(app).post('/states/').send({ state_name: 'Sample', state_code: 'S001' });
    expect(stateMasterController.create).toHaveBeenCalled();
  });

  it('PUT /:id should call update', async () => {
    (stateMasterController.update as jest.Mock).mockImplementation(ok);
    await request(app).put('/states/1').send({ state_name: 'Updated' });
    expect(stateMasterController.update).toHaveBeenCalled();
  });

  it('DELETE /:id should call delete', async () => {
    (stateMasterController.delete as jest.Mock).mockImplementation(ok);
    await request(app).delete('/states/1');
    expect(stateMasterController.delete).toHaveBeenCalled();
  });
});
