
import express from 'express';
import request from 'supertest';

jest.mock('@controllers/store-cluster.controller', () => ({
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

import router from '@routes/store-cluster.routes';
import storeClusterController from '@controllers/store-cluster.controller';

describe('StoreCluster routes', () => {
  const app = express();
  app.use(express.json());
  app.use('/store-clusters', router);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const ok = (_req: unknown, res: { status: (code: number) => { json: (body: unknown) => void } }) =>
    res.status(200).json({ success: true });


  it('GET /export/excel should call exportExcel', async () => {
    (storeClusterController.exportExcel as jest.Mock).mockImplementation(ok);
    await request(app).get('/store-clusters/export/excel');
    expect(storeClusterController.exportExcel).toHaveBeenCalled();
  });

  it('GET /import should call downloadImportTemplate', async () => {
    (storeClusterController.downloadImportTemplate as jest.Mock).mockImplementation(ok);
    await request(app).get('/store-clusters/import');
    expect(storeClusterController.downloadImportTemplate).toHaveBeenCalled();
  });

  it('POST /import should call importFile', async () => {
    (storeClusterController.importFile as jest.Mock).mockImplementation(ok);
    await request(app).post('/store-clusters/import');
    expect(storeClusterController.importFile).toHaveBeenCalled();
  });

  it('GET / should call findAll', async () => {
    (storeClusterController.findAll as jest.Mock).mockImplementation(ok);
    await request(app).get('/store-clusters/');
    expect(storeClusterController.findAll).toHaveBeenCalled();
  });

  it('GET /:id should call findById', async () => {
    (storeClusterController.findById as jest.Mock).mockImplementation(ok);
    await request(app).get('/store-clusters/1');
    expect(storeClusterController.findById).toHaveBeenCalled();
  });


  it('POST / should call create', async () => {
    (storeClusterController.create as jest.Mock).mockImplementation(
      (_req, res) => res.status(201).json({ success: true })
    );
    await request(app).post('/store-clusters/').send({ cluster_name: 'Sample' });
    expect(storeClusterController.create).toHaveBeenCalled();
  });

  it('PUT /:id should call update', async () => {
    (storeClusterController.update as jest.Mock).mockImplementation(ok);
    await request(app).put('/store-clusters/1').send({ cluster_name: 'Updated' });
    expect(storeClusterController.update).toHaveBeenCalled();
  });

  it('DELETE /:id should call delete', async () => {
    (storeClusterController.delete as jest.Mock).mockImplementation(ok);
    await request(app).delete('/store-clusters/1');
    expect(storeClusterController.delete).toHaveBeenCalled();
  });
});
