import type { ApprovalApplyContext } from '@application/approval/approval.types';
import type {
  ApprovalApplyHandler,
  ApprovalTransactionClient,
} from '@application/approval/apply-handler.port';
import { ApprovalEntityType } from '@application/constants';
import { ApprovalError } from '@application/approval/approval.errors';
import { unixTimestamp } from '@application/helpers/date.helper';

type SkuPair = { branch_id: number; vendor_sku_id: number };
type MaterialPair = { branch_id: number; vendor_material_id: number };

type BranchVendorAssignmentPayload = {
  vendor_sku: SkuPair[];
  vendor_material: MaterialPair[];
};

function asPositiveInt(value: unknown): number | null {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isInteger(n) || n <= 0) {
    return null;
  }
  return n;
}

function parsePayload(data: Record<string, unknown>): BranchVendorAssignmentPayload {
  const skuRaw = Array.isArray(data.vendor_sku) ? data.vendor_sku : [];
  const materialRaw = Array.isArray(data.vendor_material) ? data.vendor_material : [];

  const vendor_sku: SkuPair[] = [];
  for (const item of skuRaw) {
    if (!item || typeof item !== 'object') {
      throw new ApprovalError('Branch vendor assignment vendor_sku items must be objects');
    }
    const row = item as Record<string, unknown>;
    const branchId = asPositiveInt(row.branch_id);
    const vendorSkuId = asPositiveInt(row.vendor_sku_id);
    if (branchId === null || vendorSkuId === null) {
      throw new ApprovalError(
        'Branch vendor assignment vendor_sku items require positive branch_id and vendor_sku_id'
      );
    }
    vendor_sku.push({ branch_id: branchId, vendor_sku_id: vendorSkuId });
  }

  const vendor_material: MaterialPair[] = [];
  for (const item of materialRaw) {
    if (!item || typeof item !== 'object') {
      throw new ApprovalError('Branch vendor assignment vendor_material items must be objects');
    }
    const row = item as Record<string, unknown>;
    const branchId = asPositiveInt(row.branch_id);
    const vendorMaterialId = asPositiveInt(row.vendor_material_id);
    if (branchId === null || vendorMaterialId === null) {
      throw new ApprovalError(
        'Branch vendor assignment vendor_material items require positive branch_id and vendor_material_id'
      );
    }
    vendor_material.push({ branch_id: branchId, vendor_material_id: vendorMaterialId });
  }

  if (vendor_sku.length === 0 && vendor_material.length === 0) {
    throw new ApprovalError(
      'Branch vendor assignment payload requires at least one vendor_sku or vendor_material link'
    );
  }

  return { vendor_sku, vendor_material };
}

/**
 * Applies approved branch↔vendor_sku / branch↔vendor_material link mutations
 * inside the caller's DB transaction.
 */
class BranchVendorAssignmentApprovalApplyHandler implements ApprovalApplyHandler {
  readonly entityType = ApprovalEntityType.BRANCH_VENDOR_ASSIGNMENT;

  private assertTransaction(tx: ApprovalTransactionClient): void {
    if (!tx) {
      throw new ApprovalError(
        'Branch vendor assignment approval apply requires an active DB transaction'
      );
    }
  }

  async applyCreate(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const payload = parsePayload(ctx.proposedData);
    const actorId = ctx.actorId;
    const now = unixTimestamp();

    if (payload.vendor_sku.length > 0) {
      const existingSku = await tx.branchVendorSku.findMany({
        where: {
          OR: payload.vendor_sku.map((pair) => ({
            branchId: pair.branch_id,
            vendorSkuId: pair.vendor_sku_id,
          })),
        },
        select: { branchId: true, vendorSkuId: true },
      });
      if (existingSku.length > 0) {
        const first = existingSku[0];
        throw new ApprovalError(
          `Branch-vendor-SKU link already exists for branch_id ${first.branchId} and vendor_sku_id ${first.vendorSkuId}`,
          409
        );
      }

      await tx.branchVendorSku.createMany({
        data: payload.vendor_sku.map((pair) => ({
          branchId: pair.branch_id,
          vendorSkuId: pair.vendor_sku_id,
          createdBy: actorId,
          updatedBy: actorId,
          createdAt: now,
          updatedAt: now,
        })),
      });
    }

    if (payload.vendor_material.length > 0) {
      const existingMaterial = await tx.branchVendorMaterial.findMany({
        where: {
          OR: payload.vendor_material.map((pair) => ({
            branchId: pair.branch_id,
            vendorMaterialId: pair.vendor_material_id,
          })),
        },
        select: { branchId: true, vendorMaterialId: true },
      });
      if (existingMaterial.length > 0) {
        const first = existingMaterial[0];
        throw new ApprovalError(
          `Branch-vendor-material link already exists for branch_id ${first.branchId} and vendor_material_id ${first.vendorMaterialId}`,
          409
        );
      }

      await tx.branchVendorMaterial.createMany({
        data: payload.vendor_material.map((pair) => ({
          branchId: pair.branch_id,
          vendorMaterialId: pair.vendor_material_id,
          createdBy: actorId,
          updatedBy: actorId,
          createdAt: now,
          updatedAt: now,
        })),
      });
    }

    return payload.vendor_sku.length + payload.vendor_material.length;
  }

  async applyUpdate(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const payload = parsePayload(ctx.proposedData);
    const actorId = ctx.actorId;
    const now = unixTimestamp();

    const skuBranchIds = [...new Set(payload.vendor_sku.map((pair) => pair.branch_id))];
    const materialBranchIds = [
      ...new Set(payload.vendor_material.map((pair) => pair.branch_id)),
    ];

    if (skuBranchIds.length > 0) {
      await tx.branchVendorSku.deleteMany({ where: { branchId: { in: skuBranchIds } } });
    }
    if (materialBranchIds.length > 0) {
      await tx.branchVendorMaterial.deleteMany({
        where: { branchId: { in: materialBranchIds } },
      });
    }

    if (payload.vendor_sku.length > 0) {
      await tx.branchVendorSku.createMany({
        data: payload.vendor_sku.map((pair) => ({
          branchId: pair.branch_id,
          vendorSkuId: pair.vendor_sku_id,
          createdBy: actorId,
          updatedBy: actorId,
          createdAt: now,
          updatedAt: now,
        })),
      });
    }

    if (payload.vendor_material.length > 0) {
      await tx.branchVendorMaterial.createMany({
        data: payload.vendor_material.map((pair) => ({
          branchId: pair.branch_id,
          vendorMaterialId: pair.vendor_material_id,
          createdBy: actorId,
          updatedBy: actorId,
          createdAt: now,
          updatedAt: now,
        })),
      });
    }

    return payload.vendor_sku.length + payload.vendor_material.length;
  }

  async applyDelete(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const payload = parsePayload(ctx.proposedData);

    let deleted = 0;

    if (payload.vendor_sku.length > 0) {
      const result = await tx.branchVendorSku.deleteMany({
        where: {
          OR: payload.vendor_sku.map((pair) => ({
            branchId: pair.branch_id,
            vendorSkuId: pair.vendor_sku_id,
          })),
        },
      });
      deleted += result.count;
    }

    if (payload.vendor_material.length > 0) {
      const result = await tx.branchVendorMaterial.deleteMany({
        where: {
          OR: payload.vendor_material.map((pair) => ({
            branchId: pair.branch_id,
            vendorMaterialId: pair.vendor_material_id,
          })),
        },
      });
      deleted += result.count;
    }

    if (deleted === 0) {
      throw new ApprovalError('No matching branch vendor assignment links found to delete', 404);
    }

    return deleted;
  }
}

export default new BranchVendorAssignmentApprovalApplyHandler();
