import vendorAssignmentApprovalApplyHandler from '@application/approval/handlers/vendor-assignment-approval-apply.handler';
import { ApprovalError } from '@application/approval/approval.errors';

describe('VendorAssignmentApprovalApplyHandler', () => {
  const tx = {
    vendorSku: {
      findMany: jest.fn(),
      createMany: jest.fn(),
      deleteMany: jest.fn(),
    },
    vendorMaterial: {
      findMany: jest.fn(),
      createMany: jest.fn(),
      deleteMany: jest.fn(),
    },
  };

  beforeEach(() => jest.clearAllMocks());

  it('creates sku and material links on applyCreate', async () => {
    tx.vendorSku.findMany.mockResolvedValue([]);
    tx.vendorMaterial.findMany.mockResolvedValue([]);
    tx.vendorSku.createMany.mockResolvedValue({ count: 1 });
    tx.vendorMaterial.createMany.mockResolvedValue({ count: 1 });

    const count = await vendorAssignmentApprovalApplyHandler.applyCreate(
      {
        requestId: 1,
        makerId: 2,
        actorId: 9,
        proposedData: {
          sku: [{ vendor_id: 1, sku_id: 2 }],
          material: [{ vendor_id: 1, material_id: 3 }],
        },
      },
      tx as never
    );

    expect(count).toBe(2);
    expect(tx.vendorSku.createMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({
          vendorId: 1,
          skuId: 2,
          createdBy: 9,
          updatedBy: 9,
          createdAt: expect.any(Number),
          updatedAt: expect.any(Number),
        }),
      ],
    });
    expect(tx.vendorMaterial.createMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({
          vendorId: 1,
          materialId: 3,
          createdBy: 9,
          updatedBy: 9,
          createdAt: expect.any(Number),
          updatedAt: expect.any(Number),
        }),
      ],
    });
  });

  it('throws conflict when sku link already exists', async () => {
    tx.vendorSku.findMany.mockResolvedValue([{ vendorId: 1, skuId: 2 }]);

    await expect(
      vendorAssignmentApprovalApplyHandler.applyCreate(
        {
          requestId: 1,
          makerId: 2,
          actorId: 9,
          proposedData: {
            sku: [{ vendor_id: 1, sku_id: 2 }],
            material: [],
          },
        },
        tx as never
      )
    ).rejects.toBeInstanceOf(ApprovalError);

    expect(tx.vendorSku.createMany).not.toHaveBeenCalled();
  });

  it('rejects update and delete', async () => {
    await expect(
      vendorAssignmentApprovalApplyHandler.applyDelete({} as never, tx as never)
    ).rejects.toBeInstanceOf(ApprovalError);
  });

  it('replaces vendor assignments on applyUpdate', async () => {
    tx.vendorSku.deleteMany.mockResolvedValue({ count: 1 });
    tx.vendorMaterial.deleteMany.mockResolvedValue({ count: 1 });
    tx.vendorSku.createMany.mockResolvedValue({ count: 1 });
    tx.vendorMaterial.createMany.mockResolvedValue({ count: 1 });

    const count = await vendorAssignmentApprovalApplyHandler.applyUpdate(
      {
        requestId: 1,
        makerId: 2,
        actorId: 9,
        proposedData: {
          sku: [{ vendor_id: 1, sku_id: 2 }],
          material: [{ vendor_id: 1, material_id: 3 }],
        },
      },
      tx as never
    );

    expect(count).toBe(2);
    expect(tx.vendorSku.deleteMany).toHaveBeenCalledWith({ where: { vendorId: { in: [1] } } });
    expect(tx.vendorMaterial.deleteMany).toHaveBeenCalledWith({ where: { vendorId: { in: [1] } } });
  });
});
