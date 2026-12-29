
import express from 'express';
import request from 'supertest';

jest.mock('@controllers/central-vendor.controller', () => ({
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

import router from '@routes/central-vendor.routes';
import centralVendorController from '@controllers/central-vendor.controller';

describe('CentralVendor routes', () => {
  const app = express();
  app.use(express.json());
  app.use('/central-vendors', router);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const ok = (_req: unknown, res: { status: (code: number) => { json: (body: unknown) => void } }) =>
    res.status(200).json({ success: true });


  it('GET /export/excel should call exportExcel', async () => {
    (centralVendorController.exportExcel as jest.Mock).mockImplementation(ok);
    await request(app).get('/central-vendors/export/excel');
    expect(centralVendorController.exportExcel).toHaveBeenCalled();
  });

  it('GET /import should call downloadImportTemplate', async () => {
    (centralVendorController.downloadImportTemplate as jest.Mock).mockImplementation(ok);
    await request(app).get('/central-vendors/import');
    expect(centralVendorController.downloadImportTemplate).toHaveBeenCalled();
  });

  it('POST /import should call importFile', async () => {
    (centralVendorController.importFile as jest.Mock).mockImplementation(ok);
    await request(app).post('/central-vendors/import');
    expect(centralVendorController.importFile).toHaveBeenCalled();
  });

  it('GET / should call findAll', async () => {
    (centralVendorController.findAll as jest.Mock).mockImplementation(ok);
    await request(app).get('/central-vendors/');
    expect(centralVendorController.findAll).toHaveBeenCalled();
  });

  it('GET /:id should call findById', async () => {
    (centralVendorController.findById as jest.Mock).mockImplementation(ok);
    await request(app).get('/central-vendors/1');
    expect(centralVendorController.findById).toHaveBeenCalled();
  });


  it('POST / should call create', async () => {
    (centralVendorController.create as jest.Mock).mockImplementation(
      (_req, res) => res.status(201).json({ success: true })
    );
    await request(app).post('/central-vendors/').send({ vendor_name: 'Sample' });
    expect(centralVendorController.create).toHaveBeenCalled();
  });

  it('PUT /:id should call update', async () => {
    (centralVendorController.update as jest.Mock).mockImplementation(ok);
    await request(app).put('/central-vendors/1').send({ vendor_name: 'Updated' });
    expect(centralVendorController.update).toHaveBeenCalled();
  });

  it('DELETE /:id should call delete', async () => {
    (centralVendorController.delete as jest.Mock).mockImplementation(ok);
    await request(app).delete('/central-vendors/1');
    expect(centralVendorController.delete).toHaveBeenCalled();
  });
});
