import userApprovalApplyHandler from '@application/approval/handlers/user-approval-apply.handler';

jest.mock('@application/helpers/password.helper', () => ({
  hashPassword: jest.fn().mockResolvedValue('hashed-password'),
}));

describe('UserApprovalApplyHandler', () => {
  const actorId = 1;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('applyCreate should persist secondary mobile, remarks, and photo from snake-case proposed data', async () => {
    const createMock = jest.fn().mockResolvedValue({ id: 99 });
    const tx = {
      userMaster: { create: createMock, update: jest.fn() },
      userBranch: { createMany: jest.fn() },
    };

    const entityId = await userApprovalApplyHandler.applyCreate(
      {
        requestId: 1,
        proposedData: {
          name: 'Vinod Dhakad',
          email: 'vinod@example.com',
          password: 'secret',
          mobile_no2: '9876543210',
          remarks: 'Requires follow-up',
          photo_id: 15,
        },
        makerId: actorId,
        actorId,
      },
      tx as any
    );

    expect(entityId).toBe(99);
    expect(createMock).toHaveBeenCalledWith({
      data: expect.objectContaining({
        mobileNo2: '9876543210',
        remarks: 'Requires follow-up',
        photoId: 15,
        recordApprovalStatus: 'APPROVED',
      }),
    });
  });

  it('applyCreate should accept legacy camelCase mobileNo2 and photoId in proposed data', async () => {
    const updateMock = jest.fn().mockResolvedValue({ id: 38 });
    const tx = {
      userMaster: { create: jest.fn(), update: updateMock },
      userBranch: { deleteMany: jest.fn(), createMany: jest.fn() },
    };

    await userApprovalApplyHandler.applyCreate(
      {
        requestId: 1,
        entityId: 38,
        proposedData: {
          name: 'Vinod Dhakad',
          email: 'vinod@example.com',
          password: 'secret',
          mobileNo2: '9123456789',
          photoId: 20,
        },
        makerId: actorId,
        actorId,
      },
      tx as any
    );

    expect(updateMock).toHaveBeenCalledWith({
      where: { id: 38 },
      data: expect.objectContaining({
        mobileNo2: '9123456789',
        photoId: 20,
      }),
    });
  });

  it('applyUpdate should persist role_id from snake_case proposed data', async () => {
    const updateMock = jest.fn().mockResolvedValue({ id: 38 });
    const tx = {
      userMaster: { update: updateMock },
      userBranch: { deleteMany: jest.fn(), createMany: jest.fn() },
    };

    await userApprovalApplyHandler.applyUpdate(
      {
        requestId: 1,
        entityId: 38,
        proposedData: {
          name: 'vinod dhakad',
          email: 'vinod@example.com',
          role_id: 2,
        },
        makerId: actorId,
        actorId,
      },
      tx as any
    );

    expect(updateMock).toHaveBeenCalledWith({
      where: { id: 38 },
      data: expect.objectContaining({
        name: 'vinod dhakad',
        email: 'vinod@example.com',
        roleId: 2,
        recordApprovalStatus: 'APPROVED',
        updatedBy: actorId,
      }),
    });
  });

  it('applyUpdate should accept legacy camelCase roleId in proposed data', async () => {
    const updateMock = jest.fn().mockResolvedValue({ id: 38 });
    const tx = {
      userMaster: { update: updateMock },
      userBranch: { deleteMany: jest.fn(), createMany: jest.fn() },
    };

    await userApprovalApplyHandler.applyUpdate(
      {
        requestId: 1,
        entityId: 38,
        proposedData: {
          name: 'vinod dhakad',
          roleId: 3,
        },
        makerId: actorId,
        actorId,
      },
      tx as any
    );

    expect(updateMock).toHaveBeenCalledWith({
      where: { id: 38 },
      data: expect.objectContaining({
        roleId: 3,
      }),
    });
  });

  it('applyUpdate should persist secondary mobile, remarks, and photo from snake-case data', async () => {
    const updateMock = jest.fn().mockResolvedValue({ id: 38 });
    const tx = {
      userMaster: { update: updateMock },
      userBranch: { deleteMany: jest.fn(), createMany: jest.fn() },
    };

    await userApprovalApplyHandler.applyUpdate(
      {
        requestId: 1,
        entityId: 38,
        proposedData: {
          mobile_no2: '9876543210',
          remarks: 'Requires follow-up',
          photo_id: 15,
        },
        makerId: actorId,
        actorId,
      },
      tx as any
    );

    expect(updateMock).toHaveBeenCalledWith({
      where: { id: 38 },
      data: expect.objectContaining({
        mobileNo2: '9876543210',
        remarks: 'Requires follow-up',
        photoId: 15,
      }),
    });
  });

  it('applyUpdate should clear nullable user fields when explicitly set to null', async () => {
    const updateMock = jest.fn().mockResolvedValue({ id: 38 });
    const tx = {
      userMaster: { update: updateMock },
      userBranch: { deleteMany: jest.fn(), createMany: jest.fn() },
    };

    await userApprovalApplyHandler.applyUpdate(
      {
        requestId: 1,
        entityId: 38,
        proposedData: {
          mobile_no2: null,
          remarks: null,
          photo_id: null,
        },
        makerId: actorId,
        actorId,
      },
      tx as any
    );

    expect(updateMock).toHaveBeenCalledWith({
      where: { id: 38 },
      data: expect.objectContaining({
        mobileNo2: null,
        remarks: null,
        photoId: null,
      }),
    });
  });

  it('applyUpdate should persist shift_id from snake_case proposed data', async () => {
    const updateMock = jest.fn().mockResolvedValue({ id: 38 });
    const userShiftCreate = jest.fn().mockResolvedValue({ id: 1 });
    const tx = {
      userMaster: { update: updateMock },
      userBranch: { deleteMany: jest.fn(), createMany: jest.fn() },
      userShift: { create: userShiftCreate },
    };

    await userApprovalApplyHandler.applyUpdate(
      {
        requestId: 1,
        entityId: 38,
        proposedData: {
          shift_id: 7,
        },
        makerId: actorId,
        actorId,
      },
      tx as any
    );

    expect(updateMock).toHaveBeenCalledWith({
      where: { id: 38 },
      data: expect.objectContaining({
        shiftId: 7,
      }),
    });
    expect(userShiftCreate).toHaveBeenCalledWith({
      data: {
        userId: 38,
        shiftId: 7,
        createdBy: actorId,
        updatedBy: actorId,
      },
    });
  });

  it('applyUpdate should clear shift_id when null is provided', async () => {
    const updateMock = jest.fn().mockResolvedValue({ id: 38 });
    const userShiftCreate = jest.fn().mockResolvedValue({ id: 1 });
    const tx = {
      userMaster: { update: updateMock },
      userBranch: { deleteMany: jest.fn(), createMany: jest.fn() },
      userShift: { create: userShiftCreate },
    };

    await userApprovalApplyHandler.applyUpdate(
      {
        requestId: 1,
        entityId: 38,
        proposedData: {
          shift_id: null,
        },
        makerId: actorId,
        actorId,
      },
      tx as any
    );

    expect(updateMock).toHaveBeenCalledWith({
      where: { id: 38 },
      data: expect.objectContaining({
        shiftId: null,
      }),
    });
    expect(userShiftCreate).not.toHaveBeenCalled();
  });

  it('applyCreate should insert user_shifts history when shift_id is provided', async () => {
    const createMock = jest.fn().mockResolvedValue({ id: 99 });
    const userShiftCreate = jest.fn().mockResolvedValue({ id: 1 });
    const tx = {
      userMaster: { create: createMock, update: jest.fn() },
      userBranch: { createMany: jest.fn() },
      userShift: { create: userShiftCreate },
    };

    await userApprovalApplyHandler.applyCreate(
      {
        requestId: 1,
        proposedData: {
          name: 'Vinod Dhakad',
          email: 'vinod@example.com',
          password: 'secret',
          shift_id: 5,
        },
        makerId: actorId,
        actorId,
      },
      tx as any
    );

    expect(createMock).toHaveBeenCalledWith({
      data: expect.objectContaining({
        shiftId: 5,
      }),
    });
    expect(userShiftCreate).toHaveBeenCalledWith({
      data: {
        userId: 99,
        shiftId: 5,
        createdBy: actorId,
        updatedBy: actorId,
      },
    });
  });

  it('applyCreate should insert user_shifts history when approving a staged create', async () => {
    const updateMock = jest.fn().mockResolvedValue({ id: 38 });
    const userShiftCreate = jest.fn().mockResolvedValue({ id: 1 });
    const tx = {
      userMaster: { create: jest.fn(), update: updateMock },
      userBranch: { deleteMany: jest.fn(), createMany: jest.fn() },
      userShift: { create: userShiftCreate },
    };

    await userApprovalApplyHandler.applyCreate(
      {
        requestId: 1,
        entityId: 38,
        proposedData: {
          name: 'Vinod Dhakad',
          email: 'vinod@example.com',
          password: 'secret',
          shift_id: 9,
        },
        makerId: actorId,
        actorId,
      },
      tx as any
    );

    expect(updateMock).toHaveBeenCalledWith({
      where: { id: 38 },
      data: expect.objectContaining({
        shiftId: 9,
      }),
    });
    expect(userShiftCreate).toHaveBeenCalledWith({
      data: {
        userId: 38,
        shiftId: 9,
        createdBy: actorId,
        updatedBy: actorId,
      },
    });
  });
});
