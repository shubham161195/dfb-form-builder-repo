
import express from 'express';
import request from 'supertest';

jest.mock('@controllers/price-plan.controller', () => ({
  __esModule: true,
  default: {
    create: jest.fn(),
    findAll: jest.fn(),
    findById: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    findAllActive: jest.fn(),
    exportExcel: jest.fn(),
    downloadImportTemplate: jest.fn(),
    importFile: jest.fn(),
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
  optionalDecryptCustomRequestBody: (_req: unknown, _res: unknown, next: () => void) => next(),
  decryptCustomQueryParams: (_req: unknown, _res: unknown, next: () => void) => next(),
}));

jest.mock('@middleware/upload.middleware', () => ({
  ALLOWED_MIME_TYPES: { images: ['image/jpeg', 'image/png'] },
  FILE_SIZE_LIMITS: { images: 5 * 1024 * 1024 },
  upload: {
    importFile: () => (_req: unknown, _res: unknown, next: () => void) => next(),
    fields: () => (_req: unknown, _res: unknown, next: () => void) => next(),
  },
}));

import router from '@routes/price-plan.routes';
import pricePlanController from '@controllers/price-plan.controller';

describe('PricePlan routes', () => {
  const app = express();
  app.use(express.json());
  app.use('/price-plans', router);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const ok = (_req: unknown, res: { status: (code: number) => { json: (body: unknown) => void } }) =>
    res.status(200).json({ success: true });


  it('GET /export/excel should call exportExcel', async () => {
    (pricePlanController.exportExcel as jest.Mock).mockImplementation(ok);
    await request(app).get('/price-plans/export/excel');
    expect(pricePlanController.exportExcel).toHaveBeenCalled();
  });

  it('GET /import should call downloadImportTemplate', async () => {
    (pricePlanController.downloadImportTemplate as jest.Mock).mockImplementation(ok);
    await request(app).get('/price-plans/import');
    expect(pricePlanController.downloadImportTemplate).toHaveBeenCalled();
  });

  it('POST /import should call importFile', async () => {
    (pricePlanController.importFile as jest.Mock).mockImplementation(ok);
    await request(app).post('/price-plans/import');
    expect(pricePlanController.importFile).toHaveBeenCalled();
  });

  it('GET / should call findAll', async () => {
    (pricePlanController.findAll as jest.Mock).mockImplementation(ok);
    await request(app).get('/price-plans/');
    expect(pricePlanController.findAll).toHaveBeenCalled();
  });

  it('GET /:id should call findById', async () => {
    (pricePlanController.findById as jest.Mock).mockImplementation(ok);
    await request(app).get('/price-plans/1');
    expect(pricePlanController.findById).toHaveBeenCalled();
  });


  it('POST / should call create', async () => {
    (pricePlanController.create as jest.Mock).mockImplementation(
      (_req, res) => res.status(201).json({ success: true })
    );
    await request(app).post('/price-plans/').send({ sku_name: 'Sample' });
    expect(pricePlanController.create).toHaveBeenCalled();
  });

  it('PUT /:id should call update', async () => {
    (pricePlanController.update as jest.Mock).mockImplementation(ok);
    await request(app).put('/price-plans/1').send({ sku_name: 'Updated' });
    expect(pricePlanController.update).toHaveBeenCalled();
  });

  it('DELETE /:id should call delete', async () => {
    (pricePlanController.delete as jest.Mock).mockImplementation(ok);
    await request(app).delete('/price-plans/1');
    expect(pricePlanController.delete).toHaveBeenCalled();
  });
});
