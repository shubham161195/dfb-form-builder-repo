import prisma from '../databases/prisma/prisma.client';
import { logger } from '@config/logger';
import type { ApprovalTransactionClient } from '@application/approval/apply-handler.port';
import { unixTimestamp } from '@application/helpers/date.helper';

export type BranchVendorSkuPairInput = { branch_id: number; vendor_sku_id: number };
export type BranchVendorMaterialPairInput = { branch_id: number; vendor_material_id: number };

export type BranchVendorAssignmentListFilter = {
  branch_id?: number;
  vendor_sku_id?: number;
  vendor_material_id?: number;
};

class BranchVendorAssignmentRepository {
  async findExistingBranchIds(ids: number[]): Promise<number[]> {
    if (ids.length === 0) {
      return [];
    }
    try {
      const rows = await prisma.branchMaster.findMany({
        where: { id: { in: ids }, deletedAt: null },
        select: { id: true },
      });
      return rows.map((row) => row.id);
    } catch (error) {
      logger.error({ error }, 'Error finding branch ids for branch-vendor assignment:');
      throw error;
    }
  }

  async findExistingVendorSkuIds(ids: number[]): Promise<number[]> {
    if (ids.length === 0) {
      return [];
    }
    try {
      const rows = await prisma.vendorSku.findMany({
        where: { id: { in: ids } },
        select: { id: true },
      });
      return rows.map((row) => row.id);
    } catch (error) {
      logger.error({ error }, 'Error finding vendor-sku ids for branch-vendor assignment:');
      throw error;
    }
  }

  async findExistingVendorMaterialIds(ids: number[]): Promise<number[]> {
    if (ids.length === 0) {
      return [];
    }
    try {
      const rows = await prisma.vendorMaterial.findMany({
        where: { id: { in: ids } },
        select: { id: true },
      });
      return rows.map((row) => row.id);
    } catch (error) {
      logger.error({ error }, 'Error finding vendor-material ids for branch-vendor assignment:');
      throw error;
    }
  }

  async findExistingSkuPairs(
    pairs: BranchVendorSkuPairInput[]
  ): Promise<Array<{ branchId: number; vendorSkuId: number }>> {
    if (pairs.length === 0) {
      return [];
    }
    try {
      return await prisma.branchVendorSku.findMany({
        where: {
          OR: pairs.map((pair) => ({
            branchId: pair.branch_id,
            vendorSkuId: pair.vendor_sku_id,
          })),
        },
        select: { branchId: true, vendorSkuId: true },
      });
    } catch (error) {
      logger.error({ error }, 'Error finding existing branch-vendor-sku pairs:');
      throw error;
    }
  }

  async findExistingMaterialPairs(
    pairs: BranchVendorMaterialPairInput[]
  ): Promise<Array<{ branchId: number; vendorMaterialId: number }>> {
    if (pairs.length === 0) {
      return [];
    }
    try {
      return await prisma.branchVendorMaterial.findMany({
        where: {
          OR: pairs.map((pair) => ({
            branchId: pair.branch_id,
            vendorMaterialId: pair.vendor_material_id,
          })),
        },
        select: { branchId: true, vendorMaterialId: true },
      });
    } catch (error) {
      logger.error({ error }, 'Error finding existing branch-vendor-material pairs:');
      throw error;
    }
  }

  async createMany(
    sku: BranchVendorSkuPairInput[],
    material: BranchVendorMaterialPairInput[],
    actorId: number,
    tx?: ApprovalTransactionClient
  ): Promise<number> {
    const client = tx ?? prisma;
    const now = unixTimestamp();
    if (sku.length > 0) {
      await client.branchVendorSku.createMany({
        data: sku.map((pair) => ({
          branchId: pair.branch_id,
          vendorSkuId: pair.vendor_sku_id,
          createdBy: actorId,
          updatedBy: actorId,
          createdAt: now,
          updatedAt: now,
        })),
      });
    }
    if (material.length > 0) {
      await client.branchVendorMaterial.createMany({
        data: material.map((pair) => ({
          branchId: pair.branch_id,
          vendorMaterialId: pair.vendor_material_id,
          createdBy: actorId,
          updatedBy: actorId,
          createdAt: now,
          updatedAt: now,
        })),
      });
    }
    return sku.length + material.length;
  }

  private buildSkuWhere(filter?: BranchVendorAssignmentListFilter) {
    return {
      ...(filter?.branch_id ? { branchId: filter.branch_id } : {}),
      ...(filter?.vendor_sku_id ? { vendorSkuId: filter.vendor_sku_id } : {}),
    };
  }

  private buildMaterialWhere(filter?: BranchVendorAssignmentListFilter) {
    return {
      ...(filter?.branch_id ? { branchId: filter.branch_id } : {}),
      ...(filter?.vendor_material_id ? { vendorMaterialId: filter.vendor_material_id } : {}),
    };
  }

  async countAssignments(filter?: BranchVendorAssignmentListFilter): Promise<number> {
    try {
      const [skuCount, materialCount] = await Promise.all([
        prisma.branchVendorSku.count({ where: this.buildSkuWhere(filter) }),
        prisma.branchVendorMaterial.count({ where: this.buildMaterialWhere(filter) }),
      ]);
      return skuCount + materialCount;
    } catch (error) {
      logger.error({ error }, 'Error counting branch-vendor assignments:');
      throw error;
    }
  }

  async findAssignments(
    page: number,
    limit: number,
    filter?: BranchVendorAssignmentListFilter
  ): Promise<{
    vendor_sku: Awaited<ReturnType<typeof prisma.branchVendorSku.findMany>>;
    vendor_material: Awaited<ReturnType<typeof prisma.branchVendorMaterial.findMany>>;
  }> {
    try {
      const skip = (page - 1) * limit;
      const [vendor_sku, vendor_material] = await Promise.all([
        prisma.branchVendorSku.findMany({
          where: this.buildSkuWhere(filter),
          orderBy: [{ branchId: 'asc' }, { vendorSkuId: 'asc' }],
          skip,
          take: limit,
        }),
        prisma.branchVendorMaterial.findMany({
          where: this.buildMaterialWhere(filter),
          orderBy: [{ branchId: 'asc' }, { vendorMaterialId: 'asc' }],
          skip,
          take: limit,
        }),
      ]);
      return { vendor_sku, vendor_material };
    } catch (error) {
      logger.error({ error }, 'Error listing branch-vendor assignments:');
      throw error;
    }
  }

  async findAssignmentsByBranchIds(branchIds: number[]) {
    if (branchIds.length === 0) {
      return { vendor_sku: [], vendor_material: [] };
    }
    try {
      const [vendor_sku, vendor_material] = await Promise.all([
        prisma.branchVendorSku.findMany({
          where: { branchId: { in: branchIds } },
          orderBy: [{ branchId: 'asc' }, { vendorSkuId: 'asc' }],
        }),
        prisma.branchVendorMaterial.findMany({
          where: { branchId: { in: branchIds } },
          orderBy: [{ branchId: 'asc' }, { vendorMaterialId: 'asc' }],
        }),
      ]);
      return { vendor_sku, vendor_material };
    } catch (error) {
      logger.error({ error }, 'Error finding branch-vendor assignments by branch ids:');
      throw error;
    }
  }

  async replaceForBranches(
    sku: BranchVendorSkuPairInput[],
    material: BranchVendorMaterialPairInput[],
    actorId: number,
    tx: ApprovalTransactionClient
  ): Promise<number> {
    const skuBranchIds = [...new Set(sku.map((pair) => pair.branch_id))];
    const materialBranchIds = [...new Set(material.map((pair) => pair.branch_id))];

    if (skuBranchIds.length > 0) {
      await tx.branchVendorSku.deleteMany({ where: { branchId: { in: skuBranchIds } } });
    }
    if (materialBranchIds.length > 0) {
      await tx.branchVendorMaterial.deleteMany({
        where: { branchId: { in: materialBranchIds } },
      });
    }

    return this.createMany(sku, material, actorId, tx);
  }

  async deletePairs(
    sku: BranchVendorSkuPairInput[],
    material: BranchVendorMaterialPairInput[],
    _actorId?: number,
    tx?: ApprovalTransactionClient
  ): Promise<number> {
    const client = tx ?? prisma;
    let deleted = 0;

    if (sku.length > 0) {
      const result = await client.branchVendorSku.deleteMany({
        where: {
          OR: sku.map((pair) => ({
            branchId: pair.branch_id,
            vendorSkuId: pair.vendor_sku_id,
          })),
        },
      });
      deleted += result.count;
    }

    if (material.length > 0) {
      const result = await client.branchVendorMaterial.deleteMany({
        where: {
          OR: material.map((pair) => ({
            branchId: pair.branch_id,
            vendorMaterialId: pair.vendor_material_id,
          })),
        },
      });
      deleted += result.count;
    }

    return deleted;
  }
}

export default new BranchVendorAssignmentRepository();
