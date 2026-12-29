
import express from 'express';
import request from 'supertest';

jest.mock('@controllers/vendor-master.controller', () => ({
  __esModule: true,
  default: {
    create: jest.fn(),
    assign: jest.fn(),
    listAssignments: jest.fn(),
    listActiveSkuAssignments: jest.fn(),
    listActiveMaterialAssignments: jest.fn(),
    updateAssignments: jest.fn(),
    approveAssignmentApproval: jest.fn(),
    rejectAssignmentApproval: jest.fn(),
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

import router from '@routes/vendor-master.routes';
import vendorMasterController from '@controllers/vendor-master.controller';

describe('VendorMaster routes', () => {
  const app = express();
  app.use(express.json());
  app.use('/vendor-masters', router);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const ok = (_req: unknown, res: { status: (code: number) => { json: (body: unknown) => void } }) =>
    res.status(200).json({ success: true });


  it('GET /export/excel should call exportExcel', async () => {
    (vendorMasterController.exportExcel as jest.Mock).mockImplementation(ok);
    await request(app).get('/vendor-masters/export/excel');
    expect(vendorMasterController.exportExcel).toHaveBeenCalled();
  });

  it('GET /import should call downloadImportTemplate', async () => {
    (vendorMasterController.downloadImportTemplate as jest.Mock).mockImplementation(ok);
    await request(app).get('/vendor-masters/import');
    expect(vendorMasterController.downloadImportTemplate).toHaveBeenCalled();
  });

  it('POST /import should call importFile', async () => {
    (vendorMasterController.importFile as jest.Mock).mockImplementation(ok);
    await request(app).post('/vendor-masters/import');
    expect(vendorMasterController.importFile).toHaveBeenCalled();
  });

  it('GET / should call findAll', async () => {
    (vendorMasterController.findAll as jest.Mock).mockImplementation(ok);
    await request(app).get('/vendor-masters/');
    expect(vendorMasterController.findAll).toHaveBeenCalled();
  });

  it('GET /:id should call findById', async () => {
    (vendorMasterController.findById as jest.Mock).mockImplementation(ok);
    await request(app).get('/vendor-masters/1');
    expect(vendorMasterController.findById).toHaveBeenCalled();
  });


  it('POST / should call create', async () => {
    (vendorMasterController.create as jest.Mock).mockImplementation(
      (_req, res) => res.status(201).json({ success: true })
    );
    await request(app).post('/vendor-masters/').send({ name: 'Sample' });
    expect(vendorMasterController.create).toHaveBeenCalled();
  });

  it('POST /assign should call assign', async () => {
    (vendorMasterController.assign as jest.Mock).mockImplementation(
      (_req, res) => res.status(201).json({ success: true })
    );
    await request(app)
      .post('/vendor-masters/assign')
      .send({ sku: [{ vendor_id: 1, sku_id: 1 }] });
    expect(vendorMasterController.assign).toHaveBeenCalled();
  });

  it('GET /assign should call listAssignments', async () => {
    (vendorMasterController.listAssignments as jest.Mock).mockImplementation(ok);
    await request(app).get('/vendor-masters/assign');
    expect(vendorMasterController.listAssignments).toHaveBeenCalled();
  });

  it('GET /assign/sku/active-list should call listActiveSkuAssignments', async () => {
    (vendorMasterController.listActiveSkuAssignments as jest.Mock).mockImplementation(ok);
    await request(app).get('/vendor-masters/assign/sku/active-list');
    expect(vendorMasterController.listActiveSkuAssignments).toHaveBeenCalled();
  });

  it('GET /assign/material/active-list should call listActiveMaterialAssignments', async () => {
    (vendorMasterController.listActiveMaterialAssignments as jest.Mock).mockImplementation(ok);
    await request(app).get('/vendor-masters/assign/material/active-list');
    expect(vendorMasterController.listActiveMaterialAssignments).toHaveBeenCalled();
  });

  it('PUT /assign should call updateAssignments', async () => {
    (vendorMasterController.updateAssignments as jest.Mock).mockImplementation(ok);
    await request(app)
      .put('/vendor-masters/assign')
      .send({ sku: [{ vendor_id: 1, sku_id: 1 }] });
    expect(vendorMasterController.updateAssignments).toHaveBeenCalled();
  });

  it('POST /assign/approvals/:requestId/approve should call approveAssignmentApproval', async () => {
    (vendorMasterController.approveAssignmentApproval as jest.Mock).mockImplementation(ok);
    await request(app).post('/vendor-masters/assign/approvals/1/approve').send({ comment: 'ok' });
    expect(vendorMasterController.approveAssignmentApproval).toHaveBeenCalled();
  });

  it('POST /assign/approvals/:requestId/reject should call rejectAssignmentApproval', async () => {
    (vendorMasterController.rejectAssignmentApproval as jest.Mock).mockImplementation(ok);
    await request(app).post('/vendor-masters/assign/approvals/1/reject').send({ reason: 'no' });
    expect(vendorMasterController.rejectAssignmentApproval).toHaveBeenCalled();
  });

  it('PUT /:id should call update', async () => {
    (vendorMasterController.update as jest.Mock).mockImplementation(ok);
    await request(app).put('/vendor-masters/1').send({ name: 'Updated' });
    expect(vendorMasterController.update).toHaveBeenCalled();
  });

  it('DELETE /:id should call delete', async () => {
    (vendorMasterController.delete as jest.Mock).mockImplementation(ok);
    await request(app).delete('/vendor-masters/1');
    expect(vendorMasterController.delete).toHaveBeenCalled();
  });
});
