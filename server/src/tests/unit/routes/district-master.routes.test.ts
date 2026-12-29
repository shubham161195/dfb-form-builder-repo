
import express from 'express';
import request from 'supertest';

jest.mock('@controllers/district-master.controller', () => ({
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

import router from '@routes/district-master.routes';
import districtMasterController from '@controllers/district-master.controller';

describe('DistrictMaster routes', () => {
  const app = express();
  app.use(express.json());
  app.use('/districts', router);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const ok = (_req: unknown, res: { status: (code: number) => { json: (body: unknown) => void } }) =>
    res.status(200).json({ success: true });


  it('GET / should call findAll', async () => {
    (districtMasterController.findAll as jest.Mock).mockImplementation(ok);
    await request(app).get('/districts/');
    expect(districtMasterController.findAll).toHaveBeenCalled();
  });

  it('GET /:id should call findById', async () => {
    (districtMasterController.findById as jest.Mock).mockImplementation(ok);
    await request(app).get('/districts/1');
    expect(districtMasterController.findById).toHaveBeenCalled();
  });


  it('POST / should call create', async () => {
    (districtMasterController.create as jest.Mock).mockImplementation(
      (_req, res) => res.status(201).json({ success: true })
    );
    await request(app).post('/districts/').send({ district_name: 'Sample' });
    expect(districtMasterController.create).toHaveBeenCalled();
  });

  it('PUT /:id should call update', async () => {
    (districtMasterController.update as jest.Mock).mockImplementation(ok);
    await request(app).put('/districts/1').send({ district_name: 'Updated' });
    expect(districtMasterController.update).toHaveBeenCalled();
  });

  it('DELETE /:id should call delete', async () => {
    (districtMasterController.delete as jest.Mock).mockImplementation(ok);
    await request(app).delete('/districts/1');
    expect(districtMasterController.delete).toHaveBeenCalled();
  });
});
