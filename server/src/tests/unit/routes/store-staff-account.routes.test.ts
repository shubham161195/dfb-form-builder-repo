
import express from 'express';
import request from 'supertest';

jest.mock('@controllers/store-staff-account.controller', () => ({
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

import router from '@routes/store-staff-account.routes';
import storeStaffAccountController from '@controllers/store-staff-account.controller';

describe('StoreStaffAccount routes', () => {
  const app = express();
  app.use(express.json());
  app.use('/store-staff-accounts', router);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const ok = (_req: unknown, res: { status: (code: number) => { json: (body: unknown) => void } }) =>
    res.status(200).json({ success: true });


  it('GET /export/excel should call exportExcel', async () => {
    (storeStaffAccountController.exportExcel as jest.Mock).mockImplementation(ok);
    await request(app).get('/store-staff-accounts/export/excel');
    expect(storeStaffAccountController.exportExcel).toHaveBeenCalled();
  });

  it('GET /import should call downloadImportTemplate', async () => {
    (storeStaffAccountController.downloadImportTemplate as jest.Mock).mockImplementation(ok);
    await request(app).get('/store-staff-accounts/import');
    expect(storeStaffAccountController.downloadImportTemplate).toHaveBeenCalled();
  });

  it('POST /import should call importFile', async () => {
    (storeStaffAccountController.importFile as jest.Mock).mockImplementation(ok);
    await request(app).post('/store-staff-accounts/import');
    expect(storeStaffAccountController.importFile).toHaveBeenCalled();
  });

  it('GET / should call findAll', async () => {
    (storeStaffAccountController.findAll as jest.Mock).mockImplementation(ok);
    await request(app).get('/store-staff-accounts/');
    expect(storeStaffAccountController.findAll).toHaveBeenCalled();
  });

  it('GET /:id should call findById', async () => {
    (storeStaffAccountController.findById as jest.Mock).mockImplementation(ok);
    await request(app).get('/store-staff-accounts/1');
    expect(storeStaffAccountController.findById).toHaveBeenCalled();
  });


  it('POST / should call create', async () => {
    (storeStaffAccountController.create as jest.Mock).mockImplementation(
      (_req, res) => res.status(201).json({ success: true })
    );
    await request(app).post('/store-staff-accounts/').send({ staff_name: 'Sample' });
    expect(storeStaffAccountController.create).toHaveBeenCalled();
  });

  it('PUT /:id should call update', async () => {
    (storeStaffAccountController.update as jest.Mock).mockImplementation(ok);
    await request(app).put('/store-staff-accounts/1').send({ staff_name: 'Updated' });
    expect(storeStaffAccountController.update).toHaveBeenCalled();
  });

  it('DELETE /:id should call delete', async () => {
    (storeStaffAccountController.delete as jest.Mock).mockImplementation(ok);
    await request(app).delete('/store-staff-accounts/1');
    expect(storeStaffAccountController.delete).toHaveBeenCalled();
  });
});
