
import express from 'express';
import request from 'supertest';

jest.mock('@controllers/store-device.controller', () => ({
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

import router from '@routes/store-device.routes';
import storeDeviceController from '@controllers/store-device.controller';

describe('StoreDevice routes', () => {
  const app = express();
  app.use(express.json());
  app.use('/store-devices', router);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const ok = (_req: unknown, res: { status: (code: number) => { json: (body: unknown) => void } }) =>
    res.status(200).json({ success: true });


  it('GET /export/excel should call exportExcel', async () => {
    (storeDeviceController.exportExcel as jest.Mock).mockImplementation(ok);
    await request(app).get('/store-devices/export/excel');
    expect(storeDeviceController.exportExcel).toHaveBeenCalled();
  });

  it('GET /import should call downloadImportTemplate', async () => {
    (storeDeviceController.downloadImportTemplate as jest.Mock).mockImplementation(ok);
    await request(app).get('/store-devices/import');
    expect(storeDeviceController.downloadImportTemplate).toHaveBeenCalled();
  });

  it('POST /import should call importFile', async () => {
    (storeDeviceController.importFile as jest.Mock).mockImplementation(ok);
    await request(app).post('/store-devices/import');
    expect(storeDeviceController.importFile).toHaveBeenCalled();
  });

  it('GET / should call findAll', async () => {
    (storeDeviceController.findAll as jest.Mock).mockImplementation(ok);
    await request(app).get('/store-devices/');
    expect(storeDeviceController.findAll).toHaveBeenCalled();
  });

  it('GET /:id should call findById', async () => {
    (storeDeviceController.findById as jest.Mock).mockImplementation(ok);
    await request(app).get('/store-devices/1');
    expect(storeDeviceController.findById).toHaveBeenCalled();
  });


  it('POST / should call create', async () => {
    (storeDeviceController.create as jest.Mock).mockImplementation(
      (_req, res) => res.status(201).json({ success: true })
    );
    await request(app).post('/store-devices/').send({ device_type: 'Sample' });
    expect(storeDeviceController.create).toHaveBeenCalled();
  });

  it('PUT /:id should call update', async () => {
    (storeDeviceController.update as jest.Mock).mockImplementation(ok);
    await request(app).put('/store-devices/1').send({ device_type: 'Updated' });
    expect(storeDeviceController.update).toHaveBeenCalled();
  });

  it('DELETE /:id should call delete', async () => {
    (storeDeviceController.delete as jest.Mock).mockImplementation(ok);
    await request(app).delete('/store-devices/1');
    expect(storeDeviceController.delete).toHaveBeenCalled();
  });
});
