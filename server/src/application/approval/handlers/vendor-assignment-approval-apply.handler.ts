import type { ApprovalApplyContext } from '@application/approval/approval.types';
import type {
  ApprovalApplyHandler,
  ApprovalTransactionClient,
} from '@application/approval/apply-handler.port';
import { ApprovalEntityType } from '@application/constants';
import { ApprovalError } from '@application/approval/approval.errors';
import { unixTimestamp } from '@application/helpers/date.helper';

type SkuPair = { vendor_id: number; sku_id: number };
type MaterialPair = { vendor_id: number; material_id: number };

type VendorAssignmentPayload = {
  sku: SkuPair[];
  material: MaterialPair[];
};

function asPositiveInt(value: unknown): number | null {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isInteger(n) || n <= 0) {
    return null;
  }
  return n;
}

function parsePayload(data: Record<string, unknown>): VendorAssignmentPayload {
  const skuRaw = Array.isArray(data.sku) ? data.sku : [];
  const materialRaw = Array.isArray(data.material) ? data.material : [];

  const sku: SkuPair[] = [];
  for (const item of skuRaw) {
    if (!item || typeof item !== 'object') {
      throw new ApprovalError('Vendor assignment sku items must be objects');
    }
    const row = item as Record<string, unknown>;
    const vendorId = asPositiveInt(row.vendor_id ?? row.vendorId);
    const skuId = asPositiveInt(row.sku_id ?? row.skuId);
    if (vendorId === null || skuId === null) {
      throw new ApprovalError('Vendor assignment sku items require positive vendor_id and sku_id');
    }
    sku.push({ vendor_id: vendorId, sku_id: skuId });
  }

  const material: MaterialPair[] = [];
  for (const item of materialRaw) {
    if (!item || typeof item !== 'object') {
      throw new ApprovalError('Vendor assignment material items must be objects');
    }
    const row = item as Record<string, unknown>;
    const vendorId = asPositiveInt(row.vendor_id ?? row.vendorId);
    const materialId = asPositiveInt(row.material_id ?? row.materialId);
    if (vendorId === null || materialId === null) {
      throw new ApprovalError(
        'Vendor assignment material items require positive vendor_id and material_id'
      );
    }
    material.push({ vendor_id: vendorId, material_id: materialId });
  }

  if (sku.length === 0 && material.length === 0) {
    throw new ApprovalError('Vendor assignment payload requires at least one sku or material link');
  }

  return { sku, material };
}

/**
 * Applies approved vendor↔SKU / vendor↔material link creates inside the caller's DB transaction.
 */
class VendorAssignmentApprovalApplyHandler implements ApprovalApplyHandler {
  readonly entityType = ApprovalEntityType.VENDOR_ASSIGNMENT;

  private assertTransaction(tx: ApprovalTransactionClient): void {
    if (!tx) {
      throw new ApprovalError('Vendor assignment approval apply requires an active DB transaction');
    }
  }

  async applyCreate(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const payload = parsePayload(ctx.proposedData);
    const actorId = ctx.actorId;
    const now = unixTimestamp();

    if (payload.sku.length > 0) {
      const existingSku = await tx.vendorSku.findMany({
        where: {
          OR: payload.sku.map((pair) => ({
            vendorId: pair.vendor_id,
            skuId: pair.sku_id,
          })),
        },
        select: { vendorId: true, skuId: true },
      });
      if (existingSku.length > 0) {
        const first = existingSku[0];
        throw new ApprovalError(
          `Vendor-SKU link already exists for vendor_id ${first.vendorId} and sku_id ${first.skuId}`,
          409
        );
      }

      await tx.vendorSku.createMany({
        data: payload.sku.map((pair) => ({
          vendorId: pair.vendor_id,
          skuId: pair.sku_id,
          createdBy: actorId,
          updatedBy: actorId,
          createdAt: now,
          updatedAt: now,
        })),
      });
    }

    if (payload.material.length > 0) {
      const existingMaterial = await tx.vendorMaterial.findMany({
        where: {
          OR: payload.material.map((pair) => ({
            vendorId: pair.vendor_id,
            materialId: pair.material_id,
          })),
        },
        select: { vendorId: true, materialId: true },
      });
      if (existingMaterial.length > 0) {
        const first = existingMaterial[0];
        throw new ApprovalError(
          `Vendor-material link already exists for vendor_id ${first.vendorId} and material_id ${first.materialId}`,
          409
        );
      }

      await tx.vendorMaterial.createMany({
        data: payload.material.map((pair) => ({
          vendorId: pair.vendor_id,
          materialId: pair.material_id,
          createdBy: actorId,
          updatedBy: actorId,
          createdAt: now,
          updatedAt: now,
        })),
      });
    }

    return payload.sku.length + payload.material.length;
  }

  async applyUpdate(ctx: ApprovalApplyContext, tx: ApprovalTransactionClient): Promise<number> {
    this.assertTransaction(tx);
    const payload = parsePayload(ctx.proposedData);
    const actorId = ctx.actorId;
    const now = unixTimestamp();

    const skuVendorIds = [...new Set(payload.sku.map((pair) => pair.vendor_id))];
    const materialVendorIds = [...new Set(payload.material.map((pair) => pair.vendor_id))];

    if (skuVendorIds.length > 0) {
      await tx.vendorSku.deleteMany({ where: { vendorId: { in: skuVendorIds } } });
    }
    if (materialVendorIds.length > 0) {
      await tx.vendorMaterial.deleteMany({ where: { vendorId: { in: materialVendorIds } } });
    }

    if (payload.sku.length > 0) {
      await tx.vendorSku.createMany({
        data: payload.sku.map((pair) => ({
          vendorId: pair.vendor_id,
          skuId: pair.sku_id,
          createdBy: actorId,
          updatedBy: actorId,
          createdAt: now,
          updatedAt: now,
        })),
      });
    }

    if (payload.material.length > 0) {
      await tx.vendorMaterial.createMany({
        data: payload.material.map((pair) => ({
          vendorId: pair.vendor_id,
          materialId: pair.material_id,
          createdBy: actorId,
          updatedBy: actorId,
          createdAt: now,
          updatedAt: now,
        })),
      });
    }

    return payload.sku.length + payload.material.length;
  }

  async applyDelete(_ctx: ApprovalApplyContext, _tx: ApprovalTransactionClient): Promise<number> {
    throw new ApprovalError('Vendor assignment delete is not supported', 400);
  }
}

export default new VendorAssignmentApprovalApplyHandler();
