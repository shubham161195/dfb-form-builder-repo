
import express from 'express';
import request from 'supertest';

jest.mock('@controllers/sku-master.controller', () => ({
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

import router from '@routes/sku-master.routes';
import skuMasterController from '@controllers/sku-master.controller';

describe('SkuMaster routes', () => {
  const app = express();
  app.use(express.json());
  app.use('/skus', router);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const ok = (_req: unknown, res: { status: (code: number) => { json: (body: unknown) => void } }) =>
    res.status(200).json({ success: true });


  it('GET /export/excel should call exportExcel', async () => {
    (skuMasterController.exportExcel as jest.Mock).mockImplementation(ok);
    await request(app).get('/skus/export/excel');
    expect(skuMasterController.exportExcel).toHaveBeenCalled();
  });

  it('GET /import should call downloadImportTemplate', async () => {
    (skuMasterController.downloadImportTemplate as jest.Mock).mockImplementation(ok);
    await request(app).get('/skus/import');
    expect(skuMasterController.downloadImportTemplate).toHaveBeenCalled();
  });

  it('POST /import should call importFile', async () => {
    (skuMasterController.importFile as jest.Mock).mockImplementation(ok);
    await request(app).post('/skus/import');
    expect(skuMasterController.importFile).toHaveBeenCalled();
  });

  it('GET / should call findAll', async () => {
    (skuMasterController.findAll as jest.Mock).mockImplementation(ok);
    await request(app).get('/skus/');
    expect(skuMasterController.findAll).toHaveBeenCalled();
  });

  it('GET /:id should call findById', async () => {
    (skuMasterController.findById as jest.Mock).mockImplementation(ok);
    await request(app).get('/skus/1');
    expect(skuMasterController.findById).toHaveBeenCalled();
  });


  it('POST / should call create', async () => {
    (skuMasterController.create as jest.Mock).mockImplementation(
      (_req, res) => res.status(201).json({ success: true })
    );
    await request(app).post('/skus/').send({ name: 'Sample' });
    expect(skuMasterController.create).toHaveBeenCalled();
  });

  it('PUT /:id should call update', async () => {
    (skuMasterController.update as jest.Mock).mockImplementation(ok);
    await request(app).put('/skus/1').send({ name: 'Updated' });
    expect(skuMasterController.update).toHaveBeenCalled();
  });

  it('DELETE /:id should call delete', async () => {
    (skuMasterController.delete as jest.Mock).mockImplementation(ok);
    await request(app).delete('/skus/1');
    expect(skuMasterController.delete).toHaveBeenCalled();
  });
});
