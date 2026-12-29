import userPendingStorageHandler from '@application/approval/pending/user-pending-storage.handler';
import { ApprovalAction, RecordApprovalStatus } from '@application/constants';
import prisma from '@application/databases/prisma/prisma.client';

jest.mock('@application/helpers/password.helper', () => ({
  hashPassword: jest.fn().mockResolvedValue('hashed-password'),
}));

jest.mock('@application/databases/prisma/prisma.client', () => ({
  __esModule: true,
  default: {
    userMaster: { create: jest.fn(), update: jest.fn() },
  },
}));

const createMock = prisma.userMaster.create as jest.Mock;
const updateMock = prisma.userMaster.update as jest.Mock;

describe('UserPendingStorageHandler.stageCreate', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('stages secondary mobile, remarks, and photo from snake-case proposed data', async () => {
    createMock.mockResolvedValue({ id: 42 });

    await userPendingStorageHandler.stageCreate({
      name: 'Vinod Dhakad',
      email: 'VINOD@example.com',
      password: 'secret',
      mobile_no2: '9876543210',
      remarks: 'Requires follow-up',
      photo_id: 15,
    });

    expect(createMock).toHaveBeenCalledWith({
      data: expect.objectContaining({
        email: 'vinod@example.com',
        mobileNo2: '9876543210',
        remarks: 'Requires follow-up',
        photoId: 15,
        recordApprovalStatus: RecordApprovalStatus.PENDING,
      }),
    });
  });
});

describe('UserPendingStorageHandler.rollbackPending', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('marks a rejected create as REJECTED instead of soft-deleting it', async () => {
    await userPendingStorageHandler.rollbackPending(42, ApprovalAction.CREATE);

    expect(updateMock).toHaveBeenCalledWith({
      where: { id: 42 },
      data: expect.objectContaining({
        recordApprovalStatus: RecordApprovalStatus.REJECTED,
        pendingRequestId: null,
      }),
    });
    expect(updateMock.mock.calls[0][0].data.deletedAt).toBeUndefined();
  });

  it('clears pending fields on a rejected update without changing live data', async () => {
    await userPendingStorageHandler.rollbackPending(42, ApprovalAction.UPDATE);

    expect(updateMock).toHaveBeenCalledWith({
      where: { id: 42 },
      data: expect.objectContaining({ pendingRequestId: null }),
    });
    const data = updateMock.mock.calls[0][0].data;
    expect(data.recordApprovalStatus).toBeUndefined();
  });
});
