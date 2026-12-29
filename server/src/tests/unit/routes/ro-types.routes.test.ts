
import express from 'express';
import request from 'supertest';

jest.mock('@controllers/ro-types.controller', () => ({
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

import router from '@routes/ro-types.routes';
import roTypesController from '@controllers/ro-types.controller';

describe('RoTypes routes', () => {
  const app = express();
  app.use(express.json());
  app.use('/ro-types', router);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const ok = (_req: unknown, res: { status: (code: number) => { json: (body: unknown) => void } }) =>
    res.status(200).json({ success: true });


  it('GET /export/excel should call exportExcel', async () => {
    (roTypesController.exportExcel as jest.Mock).mockImplementation(ok);
    await request(app).get('/ro-types/export/excel');
    expect(roTypesController.exportExcel).toHaveBeenCalled();
  });

  it('GET /import should call downloadImportTemplate', async () => {
    (roTypesController.downloadImportTemplate as jest.Mock).mockImplementation(ok);
    await request(app).get('/ro-types/import');
    expect(roTypesController.downloadImportTemplate).toHaveBeenCalled();
  });

  it('POST /import should call importFile', async () => {
    (roTypesController.importFile as jest.Mock).mockImplementation(ok);
    await request(app).post('/ro-types/import');
    expect(roTypesController.importFile).toHaveBeenCalled();
  });

  it('GET / should call findAll', async () => {
    (roTypesController.findAll as jest.Mock).mockImplementation(ok);
    await request(app).get('/ro-types/');
    expect(roTypesController.findAll).toHaveBeenCalled();
  });

  it('GET /:id should call findById', async () => {
    (roTypesController.findById as jest.Mock).mockImplementation(ok);
    await request(app).get('/ro-types/1');
    expect(roTypesController.findById).toHaveBeenCalled();
  });


  it('POST / should call create', async () => {
    (roTypesController.create as jest.Mock).mockImplementation(
      (_req, res) => res.status(201).json({ success: true })
    );
    await request(app).post('/ro-types/').send({ name: 'Sample' });
    expect(roTypesController.create).toHaveBeenCalled();
  });

  it('PUT /:id should call update', async () => {
    (roTypesController.update as jest.Mock).mockImplementation(ok);
    await request(app).put('/ro-types/1').send({ name: 'Updated' });
    expect(roTypesController.update).toHaveBeenCalled();
  });

  it('DELETE /:id should call delete', async () => {
    (roTypesController.delete as jest.Mock).mockImplementation(ok);
    await request(app).delete('/ro-types/1');
    expect(roTypesController.delete).toHaveBeenCalled();
  });
});
