import express from 'express';
import request from 'supertest';

jest.mock('@controllers/branch-master.controller', () => ({
  __esModule: true,
  default: {
    create: jest.fn(),
    findAll: jest.fn(),
    findById: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    findAllActive: jest.fn(),
    findBranchTree: jest.fn(),
    findRootBranches: jest.fn(),
    findChildren: jest.fn(),
    findAllDescendants: jest.fn(),
    assignVendor: jest.fn(),
    listVendorAssignments: jest.fn(),
    updateVendorAssignments: jest.fn(),
    deleteVendorAssignments: jest.fn(),
    approveVendorAssignmentRequest: jest.fn(),
    rejectVendorAssignmentRequest: jest.fn(),
    approveApproval: jest.fn(),
    rejectApproval: jest.fn(),
    updateStatus: jest.fn(),
    exportExcel: jest.fn(),
    downloadImportTemplate: jest.fn(),
    importFile: jest.fn(),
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

jest.mock('@middleware/encryptDecrypt.middleware', () => {
  const actual = jest.requireActual('@middleware/encryptDecrypt.middleware');
  return {
    ...actual,
    encryptCustomResponseBody: (_req: unknown, _res: unknown, next: () => void) => next(),
    decryptCustomRequestBody: (_req: unknown, _res: unknown, next: () => void) => next(),
    decryptCustomQueryParams: (_req: unknown, _res: unknown, next: () => void) => next(),
  };
});

jest.mock('@middleware/upload.middleware', () => ({
  ALLOWED_MIME_TYPES: { images: ['image/jpeg', 'image/png'] },
  FILE_SIZE_LIMITS: { images: 5 * 1024 * 1024 },
  upload: {
    importFile: () => (_req: unknown, _res: unknown, next: () => void) => next(),
    fields: () => (_req: unknown, _res: unknown, next: () => void) => next(),
  },
}));

import router from '@routes/branch-master.routes';
import branchMasterController from '@controllers/branch-master.controller';
import { buildEncryptedQuery } from '../../helpers/custom-crypto.helper';

describe('BranchMaster routes', () => {
  const app = express();
  app.use(express.json());
  app.use('/branches', router);

  beforeEach(() => jest.clearAllMocks());

  const ok = (_req: unknown, res: any) => res.status(200).json({ success: true });

  it('GET / should call findAll', async () => {
    (branchMasterController.findAll as jest.Mock).mockImplementation(ok);
    const query = buildEncryptedQuery({ page: 1, limit: 10 });
    await request(app).get('/branches/').query(query);
    expect(branchMasterController.findAll).toHaveBeenCalled();
  });

  it('GET /tree should call findBranchTree', async () => {
    (branchMasterController.findBranchTree as jest.Mock).mockImplementation(ok);
    const query = buildEncryptedQuery({ active_only: true });
    await request(app).get('/branches/tree').query(query);
    expect(branchMasterController.findBranchTree).toHaveBeenCalled();
  });

  it('GET /export/excel should call exportExcel', async () => {
    (branchMasterController.exportExcel as jest.Mock).mockImplementation(ok);
    const query = buildEncryptedQuery({});
    await request(app).get('/branches/export/excel').query(query);
    expect(branchMasterController.exportExcel).toHaveBeenCalled();
  });

  it('GET /:id should call findById', async () => {
    (branchMasterController.findById as jest.Mock).mockImplementation(ok);
    await request(app).get('/branches/1');
    expect(branchMasterController.findById).toHaveBeenCalled();
  });

  it('POST /assign-vendor should call assignVendor', async () => {
    (branchMasterController.assignVendor as jest.Mock).mockImplementation(
      (_req, res) => res.status(201).json({ success: true })
    );
    await request(app)
      .post('/branches/assign-vendor')
      .send({ vendor_sku: [{ branch_id: 1, vendor_sku_id: 1 }] });
    expect(branchMasterController.assignVendor).toHaveBeenCalled();
  });

  it('GET /assign-vendor should call listVendorAssignments', async () => {
    (branchMasterController.listVendorAssignments as jest.Mock).mockImplementation(ok);
    await request(app).get('/branches/assign-vendor');
    expect(branchMasterController.listVendorAssignments).toHaveBeenCalled();
  });

  it('PUT /assign-vendor should call updateVendorAssignments', async () => {
    (branchMasterController.updateVendorAssignments as jest.Mock).mockImplementation(ok);
    await request(app)
      .put('/branches/assign-vendor')
      .send({ vendor_sku: [{ branch_id: 1, vendor_sku_id: 1 }] });
    expect(branchMasterController.updateVendorAssignments).toHaveBeenCalled();
  });

  it('DELETE /assign-vendor should call deleteVendorAssignments', async () => {
    (branchMasterController.deleteVendorAssignments as jest.Mock).mockImplementation(ok);
    await request(app)
      .delete('/branches/assign-vendor')
      .send({ vendor_sku: [{ branch_id: 1, vendor_sku_id: 1 }] });
    expect(branchMasterController.deleteVendorAssignments).toHaveBeenCalled();
  });

  it('POST /assign-vendor/approvals/:requestId/approve should call approveVendorAssignmentRequest', async () => {
    (branchMasterController.approveVendorAssignmentRequest as jest.Mock).mockImplementation(ok);
    await request(app)
      .post('/branches/assign-vendor/approvals/1/approve')
      .send({ comment: 'ok' });
    expect(branchMasterController.approveVendorAssignmentRequest).toHaveBeenCalled();
  });

  it('POST /assign-vendor/approvals/:requestId/reject should call rejectVendorAssignmentRequest', async () => {
    (branchMasterController.rejectVendorAssignmentRequest as jest.Mock).mockImplementation(ok);
    await request(app)
      .post('/branches/assign-vendor/approvals/1/reject')
      .send({ reason: 'no' });
    expect(branchMasterController.rejectVendorAssignmentRequest).toHaveBeenCalled();
  });
});
