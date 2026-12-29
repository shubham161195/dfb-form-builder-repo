
import express from 'express';
import request from 'supertest';

jest.mock('@controllers/image-library.controller', () => ({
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

import router from '@routes/image-library.routes';
import imageLibraryController from '@controllers/image-library.controller';

describe('ImageLibrary routes', () => {
  const app = express();
  app.use(express.json());
  app.use('/image-libraries', router);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const ok = (_req: unknown, res: { status: (code: number) => { json: (body: unknown) => void } }) =>
    res.status(200).json({ success: true });


  it('GET /export/excel should call exportExcel', async () => {
    (imageLibraryController.exportExcel as jest.Mock).mockImplementation(ok);
    await request(app).get('/image-libraries/export/excel');
    expect(imageLibraryController.exportExcel).toHaveBeenCalled();
  });

  it('GET /import should call downloadImportTemplate', async () => {
    (imageLibraryController.downloadImportTemplate as jest.Mock).mockImplementation(ok);
    await request(app).get('/image-libraries/import');
    expect(imageLibraryController.downloadImportTemplate).toHaveBeenCalled();
  });

  it('POST /import should call importFile', async () => {
    (imageLibraryController.importFile as jest.Mock).mockImplementation(ok);
    await request(app).post('/image-libraries/import');
    expect(imageLibraryController.importFile).toHaveBeenCalled();
  });

  it('GET / should call findAll', async () => {
    (imageLibraryController.findAll as jest.Mock).mockImplementation(ok);
    await request(app).get('/image-libraries/');
    expect(imageLibraryController.findAll).toHaveBeenCalled();
  });

  it('GET /:id should call findById', async () => {
    (imageLibraryController.findById as jest.Mock).mockImplementation(ok);
    await request(app).get('/image-libraries/1');
    expect(imageLibraryController.findById).toHaveBeenCalled();
  });


  it('POST / should call create', async () => {
    (imageLibraryController.create as jest.Mock).mockImplementation(
      (_req, res) => res.status(201).json({ success: true })
    );
    await request(app).post('/image-libraries/').send({ name: 'Sample' });
    expect(imageLibraryController.create).toHaveBeenCalled();
  });

  it('PUT /:id should call update', async () => {
    (imageLibraryController.update as jest.Mock).mockImplementation(ok);
    await request(app).put('/image-libraries/1').send({ name: 'Updated' });
    expect(imageLibraryController.update).toHaveBeenCalled();
  });

  it('DELETE /:id should call delete', async () => {
    (imageLibraryController.delete as jest.Mock).mockImplementation(ok);
    await request(app).delete('/image-libraries/1');
    expect(imageLibraryController.delete).toHaveBeenCalled();
  });
});
