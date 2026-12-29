import branchPendingStorageHandler from '@application/approval/pending/branch-pending-storage.handler';
import prisma from '@application/databases/prisma/prisma.client';

jest.mock('@application/databases/prisma/prisma.client', () => ({
  __esModule: true,
  default: {
    branchMaster: {
      create: jest.fn(),
    },
  },
}));

const createMock = prisma.branchMaster.create as jest.Mock;

describe('BranchPendingStorageHandler.stageCreate', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('persists createdBy from a snake-case proposed payload', async () => {
    createMock.mockResolvedValue({ id: 10 });

    await branchPendingStorageHandler.stageCreate({
      branchName: 'North',
      branchCode: 'N01',
      created_by: 2,
    });

    expect(createMock).toHaveBeenCalledWith({
      data: expect.objectContaining({ createdBy: 2 }),
    });
  });

  it('persists pin and roTypeId from a snake-case proposed payload', async () => {
    createMock.mockResolvedValue({ id: 11 });

    await branchPendingStorageHandler.stageCreate({
      branchName: 'North',
      branchCode: 'N01',
      pin: '411001',
      ro_type_id: 1,
      ifsc: 'HDFC0001234',
    });

    expect(createMock).toHaveBeenCalledWith({
      data: expect.objectContaining({
        pin: '411001',
        roTypeId: 1,
        ifsc: 'HDFC0001234',
      }),
    });
  });
});
