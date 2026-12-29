
import express from 'express';
import request from 'supertest';

jest.mock('@controllers/sales-insight.controller', () => ({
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

import router from '@routes/sales-insight.routes';
import salesInsightController from '@controllers/sales-insight.controller';

describe('SalesInsight routes', () => {
  const app = express();
  app.use(express.json());
  app.use('/sales-insights', router);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const ok = (_req: unknown, res: { status: (code: number) => { json: (body: unknown) => void } }) =>
    res.status(200).json({ success: true });


  it('GET /export/excel should call exportExcel', async () => {
    (salesInsightController.exportExcel as jest.Mock).mockImplementation(ok);
    await request(app).get('/sales-insights/export/excel');
    expect(salesInsightController.exportExcel).toHaveBeenCalled();
  });

  it('GET /import should call downloadImportTemplate', async () => {
    (salesInsightController.downloadImportTemplate as jest.Mock).mockImplementation(ok);
    await request(app).get('/sales-insights/import');
    expect(salesInsightController.downloadImportTemplate).toHaveBeenCalled();
  });

  it('POST /import should call importFile', async () => {
    (salesInsightController.importFile as jest.Mock).mockImplementation(ok);
    await request(app).post('/sales-insights/import');
    expect(salesInsightController.importFile).toHaveBeenCalled();
  });

  it('GET / should call findAll', async () => {
    (salesInsightController.findAll as jest.Mock).mockImplementation(ok);
    await request(app).get('/sales-insights/');
    expect(salesInsightController.findAll).toHaveBeenCalled();
  });

  it('GET /:id should call findById', async () => {
    (salesInsightController.findById as jest.Mock).mockImplementation(ok);
    await request(app).get('/sales-insights/1');
    expect(salesInsightController.findById).toHaveBeenCalled();
  });


  it('POST / should call create', async () => {
    (salesInsightController.create as jest.Mock).mockImplementation(
      (_req, res) => res.status(201).json({ success: true })
    );
    await request(app).post('/sales-insights/').send({ report_name: 'Sample' });
    expect(salesInsightController.create).toHaveBeenCalled();
  });

  it('PUT /:id should call update', async () => {
    (salesInsightController.update as jest.Mock).mockImplementation(ok);
    await request(app).put('/sales-insights/1').send({ report_name: 'Updated' });
    expect(salesInsightController.update).toHaveBeenCalled();
  });

  it('DELETE /:id should call delete', async () => {
    (salesInsightController.delete as jest.Mock).mockImplementation(ok);
    await request(app).delete('/sales-insights/1');
    expect(salesInsightController.delete).toHaveBeenCalled();
  });
});
