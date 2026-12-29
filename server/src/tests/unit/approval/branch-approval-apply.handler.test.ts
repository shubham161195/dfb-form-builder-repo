import branchApprovalApplyHandler from '@application/approval/handlers/branch-approval-apply.handler';
import { ApprovalError } from '@application/approval/approval.errors';

describe('BranchApprovalApplyHandler location validation', () => {
  const tx = {
    branchMaster: {
      create: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    stateMaster: { findFirst: jest.fn() },
    districtMaster: { findFirst: jest.fn() },
    cityMaster: { findFirst: jest.fn() },
    roTypes: { findFirst: jest.fn() },
    roOwnershipType: { findFirst: jest.fn() },
    menuCardMaster: { findFirst: jest.fn() },
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('rejects create approval when the location chain is no longer valid', async () => {
    tx.stateMaster.findFirst.mockResolvedValue(null);

    await expect(
      branchApprovalApplyHandler.applyCreate(
        {
          requestId: 1,
          proposedData: {
            branchName: 'North',
            branchCode: 'N01',
            stateId: 1,
            districtId: 2,
            cityId: 3,
          },
          makerId: 2,
          actorId: 3,
        },
        tx as never
      )
    ).rejects.toBeInstanceOf(ApprovalError);

    expect(tx.branchMaster.create).not.toHaveBeenCalled();
    expect(tx.branchMaster.update).not.toHaveBeenCalled();
  });

  it('preserves the maker createdBy when finalizing a staged create', async () => {
    tx.stateMaster.findFirst.mockResolvedValue({ id: 1 });
    tx.districtMaster.findFirst.mockResolvedValue({ id: 2, stateId: 1 });
    tx.cityMaster.findFirst.mockResolvedValue({ id: 3, districtId: 2 });
    tx.branchMaster.update.mockResolvedValue({ id: 10 });

    await branchApprovalApplyHandler.applyCreate(
      {
        requestId: 1,
        entityId: 10,
        proposedData: {
          branchName: 'North',
          branchCode: 'N01',
          stateId: 1,
          districtId: 2,
          cityId: 3,
          created_by: 2,
        },
        makerId: 2,
        actorId: 3,
      },
      tx as never
    );

    expect(tx.branchMaster.update).toHaveBeenCalledWith({
      where: { id: 10 },
      data: expect.objectContaining({
        createdBy: 2,
        updatedBy: 3,
      }),
    });
  });

  it('merges existing location IDs before validating a partial update', async () => {
    tx.branchMaster.findUnique.mockResolvedValue({
      id: 10,
      stateId: 1,
      districtId: 2,
      cityId: 3,
    });
    tx.stateMaster.findFirst.mockResolvedValue({ id: 1 });
    tx.districtMaster.findFirst.mockResolvedValue({ id: 2, stateId: 1 });
    tx.cityMaster.findFirst.mockResolvedValue({ id: 3, districtId: 2 });
    tx.branchMaster.update.mockResolvedValue({ id: 10 });

    await branchApprovalApplyHandler.applyUpdate(
      {
        requestId: 2,
        entityId: 10,
        proposedData: { stateId: 1 },
        makerId: 2,
        actorId: 3,
      },
      tx as never
    );

    expect(tx.branchMaster.findUnique).toHaveBeenCalledWith({
      where: { id: 10 },
      select: { stateId: true, districtId: true, cityId: true },
    });
    expect(tx.stateMaster.findFirst).toHaveBeenCalled();
    expect(tx.districtMaster.findFirst).toHaveBeenCalled();
    expect(tx.cityMaster.findFirst).toHaveBeenCalled();
    expect(tx.branchMaster.update).toHaveBeenCalled();
  });
});

describe('BranchApprovalApplyHandler extended relation fields', () => {
  const tx = {
    branchMaster: {
      create: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    stateMaster: { findFirst: jest.fn() },
    districtMaster: { findFirst: jest.fn() },
    cityMaster: { findFirst: jest.fn() },
    roTypes: { findFirst: jest.fn() },
    roOwnershipType: { findFirst: jest.fn() },
    menuCardMaster: { findFirst: jest.fn() },
  };

  function mockValidLocation() {
    tx.stateMaster.findFirst.mockResolvedValue({ id: 1 });
    tx.districtMaster.findFirst.mockResolvedValue({ id: 2, stateId: 1 });
    tx.cityMaster.findFirst.mockResolvedValue({ id: 3, districtId: 2 });
  }

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('applyCreate rejects when roTypeId does not exist in the DB', async () => {
    mockValidLocation();
    tx.roTypes.findFirst.mockResolvedValue(null);

    await expect(
      branchApprovalApplyHandler.applyCreate(
        {
          requestId: 1,
          proposedData: {
            branchName: 'North',
            branchCode: 'N01',
            stateId: 1,
            districtId: 2,
            cityId: 3,
            ro_type_id: 999,
          },
          makerId: 2,
          actorId: 3,
        },
        tx as never
      )
    ).rejects.toBeInstanceOf(ApprovalError);

    expect(tx.roTypes.findFirst).toHaveBeenCalledWith({
      where: { id: 999 },
      select: { id: true },
    });
    expect(tx.branchMaster.create).not.toHaveBeenCalled();
    expect(tx.branchMaster.update).not.toHaveBeenCalled();
  });

  it('applyCreate writes pin, roTypeId, and ifsc when all relation ids are valid', async () => {
    mockValidLocation();
    tx.roTypes.findFirst.mockResolvedValue({ id: 1 });
    tx.roOwnershipType.findFirst.mockResolvedValue({ id: 2 });
    tx.menuCardMaster.findFirst.mockResolvedValue({ id: 3 });
    tx.branchMaster.create.mockResolvedValue({ id: 20 });

    await branchApprovalApplyHandler.applyCreate(
      {
        requestId: 1,
        proposedData: {
          branchName: 'North',
          branchCode: 'N01',
          stateId: 1,
          districtId: 2,
          cityId: 3,
          pin: '411001',
          ro_type_id: 1,
          ro_ownership_type_id: 2,
          menu_card_id: 3,
          ifsc: 'HDFC0001234',
        },
        makerId: 2,
        actorId: 3,
      },
      tx as never
    );

    expect(tx.branchMaster.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        pin: '411001',
        roTypeId: 1,
        roOwnershipTypeId: 2,
        menuCardId: 3,
        ifsc: 'HDFC0001234',
      }),
    });
  });

  it('applyUpdate rejects when menuCardId does not exist in the DB', async () => {
    tx.menuCardMaster.findFirst.mockResolvedValue(null);

    await expect(
      branchApprovalApplyHandler.applyUpdate(
        {
          requestId: 2,
          entityId: 10,
          proposedData: { menu_card_id: 999 },
          makerId: 2,
          actorId: 3,
        },
        tx as never
      )
    ).rejects.toBeInstanceOf(ApprovalError);

    expect(tx.branchMaster.update).not.toHaveBeenCalled();
  });

  it('applyUpdate writes extended fields when relation ids are valid', async () => {
    tx.roTypes.findFirst.mockResolvedValue({ id: 1 });
    tx.branchMaster.update.mockResolvedValue({ id: 10 });

    await branchApprovalApplyHandler.applyUpdate(
      {
        requestId: 2,
        entityId: 10,
        proposedData: { pin: '411001', ro_type_id: 1, ifsc: 'HDFC0001234' },
        makerId: 2,
        actorId: 3,
      },
      tx as never
    );

    expect(tx.branchMaster.update).toHaveBeenCalledWith({
      where: { id: 10 },
      data: expect.objectContaining({
        pin: '411001',
        roTypeId: 1,
        ifsc: 'HDFC0001234',
      }),
    });
  });
});
