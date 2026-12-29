
import express from 'express';
import request from 'supertest';

jest.mock('@controllers/shift-master.controller', () => ({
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

import router from '@routes/shift-master.routes';
import shiftMasterController from '@controllers/shift-master.controller';

describe('ShiftMaster routes', () => {
  const app = express();
  app.use(express.json());
  app.use('/shift-masters', router);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const ok = (_req: unknown, res: { status: (code: number) => { json: (body: unknown) => void } }) =>
    res.status(200).json({ success: true });


  it('GET /export/excel should call exportExcel', async () => {
    (shiftMasterController.exportExcel as jest.Mock).mockImplementation(ok);
    await request(app).get('/shift-masters/export/excel');
    expect(shiftMasterController.exportExcel).toHaveBeenCalled();
  });

  it('GET /import should call downloadImportTemplate', async () => {
    (shiftMasterController.downloadImportTemplate as jest.Mock).mockImplementation(ok);
    await request(app).get('/shift-masters/import');
    expect(shiftMasterController.downloadImportTemplate).toHaveBeenCalled();
  });

  it('POST /import should call importFile', async () => {
    (shiftMasterController.importFile as jest.Mock).mockImplementation(ok);
    await request(app).post('/shift-masters/import');
    expect(shiftMasterController.importFile).toHaveBeenCalled();
  });

  it('GET / should call findAll', async () => {
    (shiftMasterController.findAll as jest.Mock).mockImplementation(ok);
    await request(app).get('/shift-masters/');
    expect(shiftMasterController.findAll).toHaveBeenCalled();
  });

  it('GET /:id should call findById', async () => {
    (shiftMasterController.findById as jest.Mock).mockImplementation(ok);
    await request(app).get('/shift-masters/1');
    expect(shiftMasterController.findById).toHaveBeenCalled();
  });


  it('POST / should call create', async () => {
    (shiftMasterController.create as jest.Mock).mockImplementation(
      (_req, res) => res.status(201).json({ success: true })
    );
    await request(app).post('/shift-masters/').send({ name: 'Sample' });
    expect(shiftMasterController.create).toHaveBeenCalled();
  });

  it('PUT /:id should call update', async () => {
    (shiftMasterController.update as jest.Mock).mockImplementation(ok);
    await request(app).put('/shift-masters/1').send({ name: 'Updated' });
    expect(shiftMasterController.update).toHaveBeenCalled();
  });

  it('DELETE /:id should call delete', async () => {
    (shiftMasterController.delete as jest.Mock).mockImplementation(ok);
    await request(app).delete('/shift-masters/1');
    expect(shiftMasterController.delete).toHaveBeenCalled();
  });
});
