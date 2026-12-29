import { RecordApprovalStatus } from '@application/constants';
import menuApprovalApplyHandler from '@application/approval/handlers/menu-approval-apply.handler';

describe('MenuApprovalApplyHandler', () => {
  const tx = {
    menu: {
      create: jest.fn(),
      update: jest.fn(),
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('finalizes a staged pending create when entityId is present', async () => {
    tx.menu.update.mockResolvedValue({ id: 10 });

    const entityId = await menuApprovalApplyHandler.applyCreate(
      {
        requestId: 1,
        entityId: 10,
        proposedData: {
          name: 'Reports',
          route: '/admin/reports',
          sortOrder: 1,
          isActive: true,
        },
        makerId: 2,
        actorId: 3,
      },
      tx as never
    );

    expect(entityId).toBe(10);
    expect(tx.menu.update).toHaveBeenCalledWith({
      where: { id: 10 },
      data: expect.objectContaining({
        name: 'Reports',
        route: '/admin/reports',
        isActive: true,
        recordApprovalStatus: RecordApprovalStatus.APPROVED,
        pendingRequestId: null,
      }),
    });
    expect(tx.menu.create).not.toHaveBeenCalled();
  });

  it('inserts an approved row for direct auto-approve create', async () => {
    tx.menu.create.mockResolvedValue({ id: 11 });

    const entityId = await menuApprovalApplyHandler.applyCreate(
      {
        requestId: 0,
        proposedData: {
          name: 'Settings',
          route: '/admin/settings',
        },
        makerId: 2,
        actorId: 2,
      },
      tx as never
    );

    expect(entityId).toBe(11);
    expect(tx.menu.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        name: 'Settings',
        route: '/admin/settings',
        recordApprovalStatus: RecordApprovalStatus.APPROVED,
      }),
    });
  });

  it('clears pending json fields when applying an update', async () => {
    tx.menu.update.mockResolvedValue({ id: 12 });

    await menuApprovalApplyHandler.applyUpdate(
      {
        requestId: 2,
        entityId: 12,
        proposedData: { name: 'Updated Menu' },
        makerId: 2,
        actorId: 3,
      },
      tx as never
    );

    expect(tx.menu.update).toHaveBeenCalledWith({
      where: { id: 12 },
      data: expect.objectContaining({
        name: 'Updated Menu',
        pendingRequestId: null,
      }),
    });
  });
});
