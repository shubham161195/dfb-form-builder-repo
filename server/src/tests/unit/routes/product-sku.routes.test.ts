
import express from 'express';
import request from 'supertest';

jest.mock('@controllers/product-sku.controller', () => ({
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

import router from '@routes/product-sku.routes';
import productSkuController from '@controllers/product-sku.controller';

describe('ProductSku routes', () => {
  const app = express();
  app.use(express.json());
  app.use('/product-skus', router);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const ok = (_req: unknown, res: { status: (code: number) => { json: (body: unknown) => void } }) =>
    res.status(200).json({ success: true });


  it('GET /export/excel should call exportExcel', async () => {
    (productSkuController.exportExcel as jest.Mock).mockImplementation(ok);
    await request(app).get('/product-skus/export/excel');
    expect(productSkuController.exportExcel).toHaveBeenCalled();
  });

  it('GET /import should call downloadImportTemplate', async () => {
    (productSkuController.downloadImportTemplate as jest.Mock).mockImplementation(ok);
    await request(app).get('/product-skus/import');
    expect(productSkuController.downloadImportTemplate).toHaveBeenCalled();
  });

  it('POST /import should call importFile', async () => {
    (productSkuController.importFile as jest.Mock).mockImplementation(ok);
    await request(app).post('/product-skus/import');
    expect(productSkuController.importFile).toHaveBeenCalled();
  });

  it('GET / should call findAll', async () => {
    (productSkuController.findAll as jest.Mock).mockImplementation(ok);
    await request(app).get('/product-skus/');
    expect(productSkuController.findAll).toHaveBeenCalled();
  });

  it('GET /:id should call findById', async () => {
    (productSkuController.findById as jest.Mock).mockImplementation(ok);
    await request(app).get('/product-skus/1');
    expect(productSkuController.findById).toHaveBeenCalled();
  });


  it('POST / should call create', async () => {
    (productSkuController.create as jest.Mock).mockImplementation(
      (_req, res) => res.status(201).json({ success: true })
    );
    await request(app).post('/product-skus/').send({ sku_name: 'Sample' });
    expect(productSkuController.create).toHaveBeenCalled();
  });

  it('PUT /:id should call update', async () => {
    (productSkuController.update as jest.Mock).mockImplementation(ok);
    await request(app).put('/product-skus/1').send({ sku_name: 'Updated' });
    expect(productSkuController.update).toHaveBeenCalled();
  });

  it('DELETE /:id should call delete', async () => {
    (productSkuController.delete as jest.Mock).mockImplementation(ok);
    await request(app).delete('/product-skus/1');
    expect(productSkuController.delete).toHaveBeenCalled();
  });
});
