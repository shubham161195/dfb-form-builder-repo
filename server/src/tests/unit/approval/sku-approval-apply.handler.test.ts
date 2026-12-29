import skuApprovalApplyHandler from '@application/approval/handlers/sku-approval-apply.handler';
import { ApprovalError } from '@application/approval/approval.errors';
import { RecordApprovalStatus } from '@application/constants';

describe('SkuApprovalApplyHandler combined recipe', () => {
  const tx = {
    skuMaster: {
      create: jest.fn(),
      update: jest.fn(),
    },
    recipeMaster: {
      create: jest.fn(),
      update: jest.fn(),
      findFirst: jest.fn(),
    },
  };

  beforeEach(() => jest.clearAllMocks());

  it('creates sku then recipe with skuId on applyCreate', async () => {
    tx.skuMaster.create.mockResolvedValue({ id: 42 });
    tx.recipeMaster.create.mockResolvedValue({ id: 7 });

    const id = await skuApprovalApplyHandler.applyCreate(
      {
        requestId: 1,
        makerId: 2,
        actorId: 3,
        proposedData: {
          name: 'SKU-1',
          image_id1: 1,
          image_id2: 2,
          image_id3: 3,
          skuType: { t: 1 },
          version: '1.0',
          recipe_name: 'R1',
          recipe_preparation: 'Mix and bake',
        },
      },
      tx as never
    );

    expect(id).toBe(42);
    expect(tx.skuMaster.create).toHaveBeenCalled();
    expect(tx.recipeMaster.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        version: '1.0',
        recipeName: 'R1',
        skuId: 42,
        createdBy: 3,
        updatedBy: 3,
        recordApprovalStatus: RecordApprovalStatus.APPROVED,
      }),
    });
  });

  it('updates staged sku then creates recipe with entityId on applyCreate', async () => {
    tx.skuMaster.update.mockResolvedValue({ id: 55 });
    tx.recipeMaster.create.mockResolvedValue({ id: 8 });

    const id = await skuApprovalApplyHandler.applyCreate(
      {
        requestId: 1,
        entityId: 55,
        makerId: 2,
        actorId: 3,
        proposedData: {
          name: 'SKU-staged',
          image_id1: 1,
          image_id2: 2,
          image_id3: 3,
          skuType: { t: 1 },
          version: '1.0',
          recipe_name: 'R-staged',
          recipe_preparation: 'Staged prep text',
        },
      },
      tx as never
    );

    expect(id).toBe(55);
    expect(tx.skuMaster.create).not.toHaveBeenCalled();
    expect(tx.skuMaster.update).toHaveBeenCalledWith({
      where: { id: 55 },
      data: expect.objectContaining({
        name: 'SKU-staged',
        updatedBy: 3,
        recordApprovalStatus: RecordApprovalStatus.APPROVED,
      }),
    });
    expect(tx.recipeMaster.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        version: '1.0',
        recipeName: 'R-staged',
        skuId: 55,
        createdBy: 3,
        updatedBy: 3,
        recordApprovalStatus: RecordApprovalStatus.APPROVED,
      }),
    });
  });

  it('rejects create when recipe fields missing', async () => {
    await expect(
      skuApprovalApplyHandler.applyCreate(
        {
          requestId: 1,
          makerId: 2,
          actorId: 3,
          proposedData: {
            name: 'SKU-1',
            image_id1: 1,
            image_id2: 2,
            image_id3: 3,
            skuType: { t: 1 },
          },
        },
        tx as never
      )
    ).rejects.toBeInstanceOf(ApprovalError);
    expect(tx.skuMaster.create).not.toHaveBeenCalled();
  });

  it('updates sku and owned recipe on applyUpdate', async () => {
    tx.recipeMaster.findFirst.mockResolvedValue({ id: 7, skuId: 10 });
    tx.skuMaster.update.mockResolvedValue({ id: 10 });
    tx.recipeMaster.update.mockResolvedValue({ id: 7 });

    await skuApprovalApplyHandler.applyUpdate(
      {
        requestId: 1,
        entityId: 10,
        makerId: 2,
        actorId: 3,
        proposedData: {
          name: 'SKU-2',
          recipe_id: 7,
          version: '2.0',
          recipe_name: 'R2',
        },
      },
      tx as never
    );

    expect(tx.skuMaster.update).toHaveBeenCalled();
    expect(tx.recipeMaster.update).toHaveBeenCalledWith({
      where: { id: 7 },
      data: expect.objectContaining({
        version: '2.0',
        recipeName: 'R2',
        updatedBy: 3,
      }),
    });
  });

  it('rejects update when recipe_id does not belong to sku', async () => {
    tx.recipeMaster.findFirst.mockResolvedValue(null);

    await expect(
      skuApprovalApplyHandler.applyUpdate(
        {
          requestId: 1,
          entityId: 10,
          makerId: 2,
          actorId: 3,
          proposedData: {
            recipe_id: 99,
            recipe_name: 'Nope',
          },
        },
        tx as never
      )
    ).rejects.toBeInstanceOf(ApprovalError);
  });
});
