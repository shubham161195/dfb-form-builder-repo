
import express from 'express';
import request from 'supertest';

jest.mock('@controllers/material.controller', () => ({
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

import router from '@routes/material.routes';
import materialController from '@controllers/material.controller';

describe('Material routes', () => {
  const app = express();
  app.use(express.json());
  app.use('/materials', router);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const ok = (_req: unknown, res: { status: (code: number) => { json: (body: unknown) => void } }) =>
    res.status(200).json({ success: true });


  it('GET /export/excel should call exportExcel', async () => {
    (materialController.exportExcel as jest.Mock).mockImplementation(ok);
    await request(app).get('/materials/export/excel');
    expect(materialController.exportExcel).toHaveBeenCalled();
  });

  it('GET /import should call downloadImportTemplate', async () => {
    (materialController.downloadImportTemplate as jest.Mock).mockImplementation(ok);
    await request(app).get('/materials/import');
    expect(materialController.downloadImportTemplate).toHaveBeenCalled();
  });

  it('POST /import should call importFile', async () => {
    (materialController.importFile as jest.Mock).mockImplementation(ok);
    await request(app).post('/materials/import');
    expect(materialController.importFile).toHaveBeenCalled();
  });

  it('GET / should call findAll', async () => {
    (materialController.findAll as jest.Mock).mockImplementation(ok);
    await request(app).get('/materials/');
    expect(materialController.findAll).toHaveBeenCalled();
  });

  it('GET /:id should call findById', async () => {
    (materialController.findById as jest.Mock).mockImplementation(ok);
    await request(app).get('/materials/1');
    expect(materialController.findById).toHaveBeenCalled();
  });


  it('POST / should call create', async () => {
    (materialController.create as jest.Mock).mockImplementation(
      (_req, res) => res.status(201).json({ success: true })
    );
    await request(app).post('/materials/').send({ name: 'Sample' });
    expect(materialController.create).toHaveBeenCalled();
  });

  it('PUT /:id should call update', async () => {
    (materialController.update as jest.Mock).mockImplementation(ok);
    await request(app).put('/materials/1').send({ name: 'Updated' });
    expect(materialController.update).toHaveBeenCalled();
  });

  it('DELETE /:id should call delete', async () => {
    (materialController.delete as jest.Mock).mockImplementation(ok);
    await request(app).delete('/materials/1');
    expect(materialController.delete).toHaveBeenCalled();
  });
});
