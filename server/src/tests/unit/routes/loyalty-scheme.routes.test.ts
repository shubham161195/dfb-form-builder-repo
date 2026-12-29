
import express from 'express';
import request from 'supertest';

jest.mock('@controllers/loyalty-scheme.controller', () => ({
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

import router from '@routes/loyalty-scheme.routes';
import loyaltySchemeController from '@controllers/loyalty-scheme.controller';

describe('LoyaltyScheme routes', () => {
  const app = express();
  app.use(express.json());
  app.use('/loyalty-schemes', router);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const ok = (_req: unknown, res: { status: (code: number) => { json: (body: unknown) => void } }) =>
    res.status(200).json({ success: true });


  it('GET /export/excel should call exportExcel', async () => {
    (loyaltySchemeController.exportExcel as jest.Mock).mockImplementation(ok);
    await request(app).get('/loyalty-schemes/export/excel');
    expect(loyaltySchemeController.exportExcel).toHaveBeenCalled();
  });

  it('GET /import should call downloadImportTemplate', async () => {
    (loyaltySchemeController.downloadImportTemplate as jest.Mock).mockImplementation(ok);
    await request(app).get('/loyalty-schemes/import');
    expect(loyaltySchemeController.downloadImportTemplate).toHaveBeenCalled();
  });

  it('POST /import should call importFile', async () => {
    (loyaltySchemeController.importFile as jest.Mock).mockImplementation(ok);
    await request(app).post('/loyalty-schemes/import');
    expect(loyaltySchemeController.importFile).toHaveBeenCalled();
  });

  it('GET / should call findAll', async () => {
    (loyaltySchemeController.findAll as jest.Mock).mockImplementation(ok);
    await request(app).get('/loyalty-schemes/');
    expect(loyaltySchemeController.findAll).toHaveBeenCalled();
  });

  it('GET /:id should call findById', async () => {
    (loyaltySchemeController.findById as jest.Mock).mockImplementation(ok);
    await request(app).get('/loyalty-schemes/1');
    expect(loyaltySchemeController.findById).toHaveBeenCalled();
  });


  it('POST / should call create', async () => {
    (loyaltySchemeController.create as jest.Mock).mockImplementation(
      (_req, res) => res.status(201).json({ success: true })
    );
    await request(app).post('/loyalty-schemes/').send({ customer_name: 'Sample' });
    expect(loyaltySchemeController.create).toHaveBeenCalled();
  });

  it('PUT /:id should call update', async () => {
    (loyaltySchemeController.update as jest.Mock).mockImplementation(ok);
    await request(app).put('/loyalty-schemes/1').send({ customer_name: 'Updated' });
    expect(loyaltySchemeController.update).toHaveBeenCalled();
  });

  it('DELETE /:id should call delete', async () => {
    (loyaltySchemeController.delete as jest.Mock).mockImplementation(ok);
    await request(app).delete('/loyalty-schemes/1');
    expect(loyaltySchemeController.delete).toHaveBeenCalled();
  });
});
