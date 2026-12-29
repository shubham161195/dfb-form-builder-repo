
import express from 'express';
import request from 'supertest';

jest.mock('@controllers/stock-order.controller', () => ({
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

import router from '@routes/stock-order.routes';
import stockOrderController from '@controllers/stock-order.controller';

describe('StockOrder routes', () => {
  const app = express();
  app.use(express.json());
  app.use('/stock-orders', router);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const ok = (_req: unknown, res: { status: (code: number) => { json: (body: unknown) => void } }) =>
    res.status(200).json({ success: true });


  it('GET /export/excel should call exportExcel', async () => {
    (stockOrderController.exportExcel as jest.Mock).mockImplementation(ok);
    await request(app).get('/stock-orders/export/excel');
    expect(stockOrderController.exportExcel).toHaveBeenCalled();
  });

  it('GET /import should call downloadImportTemplate', async () => {
    (stockOrderController.downloadImportTemplate as jest.Mock).mockImplementation(ok);
    await request(app).get('/stock-orders/import');
    expect(stockOrderController.downloadImportTemplate).toHaveBeenCalled();
  });

  it('POST /import should call importFile', async () => {
    (stockOrderController.importFile as jest.Mock).mockImplementation(ok);
    await request(app).post('/stock-orders/import');
    expect(stockOrderController.importFile).toHaveBeenCalled();
  });

  it('GET / should call findAll', async () => {
    (stockOrderController.findAll as jest.Mock).mockImplementation(ok);
    await request(app).get('/stock-orders/');
    expect(stockOrderController.findAll).toHaveBeenCalled();
  });

  it('GET /:id should call findById', async () => {
    (stockOrderController.findById as jest.Mock).mockImplementation(ok);
    await request(app).get('/stock-orders/1');
    expect(stockOrderController.findById).toHaveBeenCalled();
  });


  it('POST / should call create', async () => {
    (stockOrderController.create as jest.Mock).mockImplementation(
      (_req, res) => res.status(201).json({ success: true })
    );
    await request(app).post('/stock-orders/').send({ order_id: 'Sample' });
    expect(stockOrderController.create).toHaveBeenCalled();
  });

  it('PUT /:id should call update', async () => {
    (stockOrderController.update as jest.Mock).mockImplementation(ok);
    await request(app).put('/stock-orders/1').send({ order_id: 'Updated' });
    expect(stockOrderController.update).toHaveBeenCalled();
  });

  it('DELETE /:id should call delete', async () => {
    (stockOrderController.delete as jest.Mock).mockImplementation(ok);
    await request(app).delete('/stock-orders/1');
    expect(stockOrderController.delete).toHaveBeenCalled();
  });
});
