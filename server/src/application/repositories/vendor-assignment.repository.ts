import prisma from '../databases/prisma/prisma.client';
import { logger } from '@config/logger';
import type { ApprovalTransactionClient } from '@application/approval/apply-handler.port';
import { unixTimestamp } from '@application/helpers/date.helper';
import { MaterialStatus, SkuStatus } from '@application/databases/prisma/sqlite-enums';

export type VendorSkuPairInput = { vendor_id: number; sku_id: number };
export type VendorMaterialPairInput = { vendor_id: number; material_id: number };

export type VendorAssignmentListFilter = {
  vendor_id?: number;
  sku_id?: number;
  material_id?: number;
};

class VendorAssignmentRepository {
  async findExistingVendorIds(ids: number[]): Promise<number[]> {
    if (ids.length === 0) {
      return [];
    }
    try {
      const rows = await prisma.vendorMaster.findMany({
        where: { id: { in: ids }, deletedAt: null },
        select: { id: true },
      });
      return rows.map((row) => row.id);
    } catch (error) {
      logger.error({ error }, 'Error finding vendor ids for assignment:');
      throw error;
    }
  }

  async findExistingSkuIds(ids: number[]): Promise<number[]> {
    if (ids.length === 0) {
      return [];
    }
    try {
      const rows = await prisma.skuMaster.findMany({
        where: { id: { in: ids }, deletedAt: null },
        select: { id: true },
      });
      return rows.map((row) => row.id);
    } catch (error) {
      logger.error({ error }, 'Error finding sku ids for assignment:');
      throw error;
    }
  }

  async findExistingMaterialIds(ids: number[]): Promise<number[]> {
    if (ids.length === 0) {
      return [];
    }
    try {
      const rows = await prisma.material.findMany({
        where: { id: { in: ids }, deletedAt: null },
        select: { id: true },
      });
      return rows.map((row) => row.id);
    } catch (error) {
      logger.error({ error }, 'Error finding material ids for assignment:');
      throw error;
    }
  }

  async findExistingSkuPairs(
    pairs: VendorSkuPairInput[]
  ): Promise<Array<{ vendorId: number; skuId: number }>> {
    if (pairs.length === 0) {
      return [];
    }
    try {
      return await prisma.vendorSku.findMany({
        where: {
          OR: pairs.map((pair) => ({
            vendorId: pair.vendor_id,
            skuId: pair.sku_id,
          })),
        },
        select: { vendorId: true, skuId: true },
      });
    } catch (error) {
      logger.error({ error }, 'Error finding existing vendor-sku pairs:');
      throw error;
    }
  }

  async findExistingMaterialPairs(
    pairs: VendorMaterialPairInput[]
  ): Promise<Array<{ vendorId: number; materialId: number }>> {
    if (pairs.length === 0) {
      return [];
    }
    try {
      return await prisma.vendorMaterial.findMany({
        where: {
          OR: pairs.map((pair) => ({
            vendorId: pair.vendor_id,
            materialId: pair.material_id,
          })),
        },
        select: { vendorId: true, materialId: true },
      });
    } catch (error) {
      logger.error({ error }, 'Error finding existing vendor-material pairs:');
      throw error;
    }
  }

  async createMany(
    sku: VendorSkuPairInput[],
    material: VendorMaterialPairInput[],
    actorId: number,
    tx?: ApprovalTransactionClient
  ): Promise<number> {
    const client = tx ?? prisma;
    const now = unixTimestamp();
    if (sku.length > 0) {
      await client.vendorSku.createMany({
        data: sku.map((pair) => ({
          vendorId: pair.vendor_id,
          skuId: pair.sku_id,
          createdBy: actorId,
          updatedBy: actorId,
          createdAt: now,
          updatedAt: now,
        })),
      });
    }
    if (material.length > 0) {
      await client.vendorMaterial.createMany({
        data: material.map((pair) => ({
          vendorId: pair.vendor_id,
          materialId: pair.material_id,
          createdBy: actorId,
          updatedBy: actorId,
          createdAt: now,
          updatedAt: now,
        })),
      });
    }
    return sku.length + material.length;
  }

  private buildSkuWhere(filter?: VendorAssignmentListFilter) {
    return {
      ...(filter?.vendor_id ? { vendorId: filter.vendor_id } : {}),
      ...(filter?.sku_id ? { skuId: filter.sku_id } : {}),
    };
  }

  private buildMaterialWhere(filter?: VendorAssignmentListFilter) {
    return {
      ...(filter?.vendor_id ? { vendorId: filter.vendor_id } : {}),
      ...(filter?.material_id ? { materialId: filter.material_id } : {}),
    };
  }

  async countAssignments(filter?: VendorAssignmentListFilter): Promise<number> {
    try {
      const [skuCount, materialCount] = await Promise.all([
        prisma.vendorSku.count({ where: this.buildSkuWhere(filter) }),
        prisma.vendorMaterial.count({ where: this.buildMaterialWhere(filter) }),
      ]);
      return skuCount + materialCount;
    } catch (error) {
      logger.error({ error }, 'Error counting vendor assignments:');
      throw error;
    }
  }

  async findAssignments(
    page: number,
    limit: number,
    filter?: VendorAssignmentListFilter
  ): Promise<{ sku: Awaited<ReturnType<typeof prisma.vendorSku.findMany>>; material: Awaited<ReturnType<typeof prisma.vendorMaterial.findMany>> }> {
    try {
      const skip = (page - 1) * limit;
      const [sku, material] = await Promise.all([
        prisma.vendorSku.findMany({
          where: this.buildSkuWhere(filter),
          orderBy: [{ vendorId: 'asc' }, { skuId: 'asc' }],
          skip,
          take: limit,
        }),
        prisma.vendorMaterial.findMany({
          where: this.buildMaterialWhere(filter),
          orderBy: [{ vendorId: 'asc' }, { materialId: 'asc' }],
          skip,
          take: limit,
        }),
      ]);
      return { sku, material };
    } catch (error) {
      logger.error({ error }, 'Error listing vendor assignments:');
      throw error;
    }
  }

  async findAssignmentsByVendorIds(vendorIds: number[]) {
    if (vendorIds.length === 0) {
      return { sku: [], material: [] };
    }
    try {
      const [sku, material] = await Promise.all([
        prisma.vendorSku.findMany({
          where: { vendorId: { in: vendorIds } },
          orderBy: [{ vendorId: 'asc' }, { skuId: 'asc' }],
        }),
        prisma.vendorMaterial.findMany({
          where: { vendorId: { in: vendorIds } },
          orderBy: [{ vendorId: 'asc' }, { materialId: 'asc' }],
        }),
      ]);
      return { sku, material };
    } catch (error) {
      logger.error({ error }, 'Error finding vendor assignments by vendor ids:');
      throw error;
    }
  }

  async findActiveAssignedSkusByVendorId(
    vendorId: number
  ): Promise<Array<{ id: number; name: string }>> {
    try {
      const skuLinks = await prisma.vendorSku.findMany({
        where: {
          vendorId,
          sku: {
            status: SkuStatus.ACTIVE,
            deletedAt: null,
          },
        },
        select: {
          sku: {
            select: { id: true, name: true },
          },
        },
        orderBy: { sku: { name: 'asc' } },
      });
      return skuLinks.map((row) => row.sku);
    } catch (error) {
      logger.error({ error }, 'Error finding active vendor sku assignments by vendor id:');
      throw error;
    }
  }

  async findActiveAssignedMaterialsByVendorId(
    vendorId: number
  ): Promise<Array<{ id: number; name: string }>> {
    try {
      const materialLinks = await prisma.vendorMaterial.findMany({
        where: {
          vendorId,
          material: {
            status: MaterialStatus.ACTIVE,
            deletedAt: null,
          },
        },
        select: {
          material: {
            select: { id: true, name: true },
          },
        },
        orderBy: { material: { name: 'asc' } },
      });
      return materialLinks.map((row) => row.material);
    } catch (error) {
      logger.error({ error }, 'Error finding active vendor material assignments by vendor id:');
      throw error;
    }
  }

  async replaceForVendors(
    sku: VendorSkuPairInput[],
    material: VendorMaterialPairInput[],
    actorId: number,
    tx: ApprovalTransactionClient
  ): Promise<number> {
    const skuVendorIds = [...new Set(sku.map((pair) => pair.vendor_id))];
    const materialVendorIds = [...new Set(material.map((pair) => pair.vendor_id))];

    if (skuVendorIds.length > 0) {
      await tx.vendorSku.deleteMany({ where: { vendorId: { in: skuVendorIds } } });
    }
    if (materialVendorIds.length > 0) {
      await tx.vendorMaterial.deleteMany({ where: { vendorId: { in: materialVendorIds } } });
    }

    return this.createMany(sku, material, actorId, tx);
  }
}

export default new VendorAssignmentRepository();
