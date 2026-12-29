
import express from 'express';
import request from 'supertest';

jest.mock('@controllers/city-master.controller', () => ({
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

import router from '@routes/city-master.routes';
import cityMasterController from '@controllers/city-master.controller';

describe('CityMaster routes', () => {
  const app = express();
  app.use(express.json());
  app.use('/cities', router);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const ok = (_req: unknown, res: { status: (code: number) => { json: (body: unknown) => void } }) =>
    res.status(200).json({ success: true });


  it('GET / should call findAll', async () => {
    (cityMasterController.findAll as jest.Mock).mockImplementation(ok);
    await request(app).get('/cities/');
    expect(cityMasterController.findAll).toHaveBeenCalled();
  });

  it('GET /:id should call findById', async () => {
    (cityMasterController.findById as jest.Mock).mockImplementation(ok);
    await request(app).get('/cities/1');
    expect(cityMasterController.findById).toHaveBeenCalled();
  });


  it('POST / should call create', async () => {
    (cityMasterController.create as jest.Mock).mockImplementation(
      (_req, res) => res.status(201).json({ success: true })
    );
    await request(app).post('/cities/').send({ name: 'Sample' });
    expect(cityMasterController.create).toHaveBeenCalled();
  });

  it('PUT /:id should call update', async () => {
    (cityMasterController.update as jest.Mock).mockImplementation(ok);
    await request(app).put('/cities/1').send({ name: 'Updated' });
    expect(cityMasterController.update).toHaveBeenCalled();
  });

  it('DELETE /:id should call delete', async () => {
    (cityMasterController.delete as jest.Mock).mockImplementation(ok);
    await request(app).delete('/cities/1');
    expect(cityMasterController.delete).toHaveBeenCalled();
  });
});
