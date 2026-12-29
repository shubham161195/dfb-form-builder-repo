/**
 * Branch Repository
 * Data access layer for branch master operations.
 */

import { BaseRepository } from './base.repository';
import prisma from '../databases/prisma/prisma.client';
import { BranchMaster, Prisma } from '@prisma/client';
import { BranchStatus } from '@application/databases/prisma/sqlite-enums';
import { logger } from '@config/logger';
import { withNotDeleted } from './soft-delete.helper';
import {
  withApprovedOnly,
  withApprovedOrPending,
} from '@application/helpers/record-approval.helper';
import { RecordApprovalStatus } from '@application/constants';
import { buildSearchOrFromJson } from '@helpers/search-config.helper';

const SEARCH_CONFIG_KEY = 'search/branch-master-search.json';
const FALLBACK_SEARCH_FIELDS = ['branchName', 'branchCode', 'address'] as const;
const SEARCH_FIELD_ALLOWLIST = new Set(['branchName', 'branchCode', 'address']);

/** Maps API sort fields to Prisma order-by columns */
const SORT_FIELD_MAP: Record<string, keyof Prisma.BranchMasterOrderByWithRelationInput> = {
  id: 'id',
  branchName: 'branchName',
  branch_name: 'branchName',
  branchCode: 'branchCode',
  branch_code: 'branchCode',
  createdAt: 'createdAt',
  created_at: 'createdAt',
};

/** Resolve list sort options into a Prisma order-by clause */
function resolveOrderBy(
  sortBy?: string,
  sortOrder?: string
): Prisma.BranchMasterOrderByWithRelationInput {
  const order = (sortOrder?.toLowerCase() === 'desc' ? 'desc' : 'asc') as Prisma.SortOrder;
  const field = sortBy ? SORT_FIELD_MAP[sortBy] : undefined;
  return field ? { [field]: order } : { createdAt: 'desc' };
}

/** Normalize API status values to Prisma branch status enum */
function normalizeBranchStatus(status: string): BranchStatus | undefined {
  const normalized = status.trim().toUpperCase();
  return normalized in BranchStatus ? (normalized as BranchStatus) : undefined;
}

export type BranchListFilter = {
  search?: string;
  status?: BranchStatus | string;
  parentId?: number | null;
  stateId?: number;
  districtId?: number;
  cityId?: number;
  accessibleIds?: number[];
  sortBy?: string;
  sortOrder?: string;
  includePendingApproval?: boolean;
};

type BranchWithRelations = BranchMaster & {
  parent?: { id: number; branchName: string; branchCode: string } | null;
  userBranches?: { id: number }[];
};

/** Repository for branch master CRUD and hierarchy queries */
export class BranchRepository extends BaseRepository<BranchMaster> {
  /** Initialize repository against the branchMaster Prisma model */
  constructor() {
    super('branchMaster');
  }

  private applyAccessibleIdsFilter(
    where: Prisma.BranchMasterWhereInput,
    accessibleIds?: number[]
  ): void {
    if (accessibleIds === undefined) {
      return;
    }

    where.id =
      accessibleIds.length > 0 ? { in: accessibleIds } : { equals: -1 };
  }

  private async buildListWhere(filter?: BranchListFilter): Promise<Prisma.BranchMasterWhereInput> {
    const where = filter?.includePendingApproval
      ? withApprovedOrPending<Prisma.BranchMasterWhereInput>({})
      : withApprovedOnly<Prisma.BranchMasterWhereInput>({});

    if (filter?.search) {
      where.OR = await buildSearchOrFromJson({
        configKey: SEARCH_CONFIG_KEY,
        fallbackFields: FALLBACK_SEARCH_FIELDS,
        allowlist: [...SEARCH_FIELD_ALLOWLIST],
        search: filter.search,
      });
    }

    if (filter?.status !== undefined) {
      const normalized =
        typeof filter.status === 'string'
          ? normalizeBranchStatus(filter.status)
          : filter.status;
      if (normalized) {
        where.status = normalized;
      }
    }

    if (filter?.parentId !== undefined) {
      where.parentId = filter.parentId;
    }

    if (filter?.stateId !== undefined) {
      where.stateId = filter.stateId;
    }
    if (filter?.districtId !== undefined) {
      where.districtId = filter.districtId;
    }
    if (filter?.cityId !== undefined) {
      where.cityId = filter.cityId;
    }

    this.applyAccessibleIdsFilter(where, filter?.accessibleIds);

    return where;
  }

  /**
   * Find active branch by ID
   */
  async findById(id: number | string): Promise<BranchMaster | null> {
    try {
      const branch = await prisma.branchMaster.findFirst({
        where: withNotDeleted({
          id: typeof id === 'string' ? parseInt(id, 10) : id,
          status: BranchStatus.ACTIVE,
        }),
      });
      return branch;
    } catch (error) {
      logger.error({ error }, 'Error finding branch by ID:');
      throw error;
    }
  }

  /**
   * Find branch by ID including inactive status
   */
  async findByIdIncludingInactive(id: number | string): Promise<BranchMaster | null> {
    const branchId = typeof id === 'string' ? parseInt(id, 10) : id;
    if (!Number.isInteger(branchId) || branchId <= 0) {
      return null;
    }

    try {
      const branch = await prisma.branchMaster.findUnique({ where: { id: branchId } });
      if (!branch || branch.deletedAt != null) {
        return null;
      }
      return branch;
    } catch (error) {
      logger.error({ error }, 'Error finding branch by ID including inactive:');
      throw error;
    }
  }

  /**
   * Find branch by ID without soft-delete or approval filters
   */
  async findByIdUnscoped(id: number): Promise<BranchMaster | null> {
    try {
      return await prisma.branchMaster.findUnique({ where: { id } });
    } catch (error) {
      logger.error({ error }, 'Error finding branch by ID unscoped:');
      throw error;
    }
  }

  /**
   * Find branch by code
   */
  async findByCode(code: string): Promise<BranchMaster | null> {
    try {
      const branch = await prisma.branchMaster.findFirst({
        where: withNotDeleted({
          branchCode: code,
          status: BranchStatus.ACTIVE,
        }),
      });
      return branch;
    } catch (error) {
      logger.error({ error }, 'Error finding branch by code:');
      throw error;
    }
  }

  /**
   * Find branch by code for import upsert, including soft-deleted rows
   */
  async findByCodeForImport(code: string): Promise<BranchMaster | null> {
    return prisma.branchMaster.findFirst({
      where: {
        branchCode: code,
        recordApprovalStatus: { not: RecordApprovalStatus.REJECTED },
      },
      orderBy: { deletedAt: 'asc' },
    });
  }

  /**
   * Resolve branch names for a set of IDs
   */
  async findNamesByIds(ids: number[]): Promise<Map<number, string>> {
    if (ids.length === 0) {
      return new Map();
    }

    try {
      const branches = await prisma.branchMaster.findMany({
        where: withNotDeleted({ id: { in: ids } }),
        select: { id: true, branchName: true },
      });
      return new Map(branches.map((branch) => [branch.id, branch.branchName]));
    } catch (error) {
      logger.error({ error }, 'Error finding branch names by ids:');
      throw error;
    }
  }

  /**
   * Find branch with parent and children
   */
  async findWithHierarchy(id: number) {
    try {
      const branch = await prisma.branchMaster.findFirst({
        where: withNotDeleted({ id }),
        include: {
          parent: true,
          children: {
            where: withNotDeleted({ status: BranchStatus.ACTIVE }),
            orderBy: { branchName: 'asc' },
          },
          users: true,
          userBranches: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                },
              },
            },
          },
        },
      });
      return branch;
    } catch (error) {
      logger.error({ error }, 'Error finding branch with hierarchy:');
      throw error;
    }
  }

  /**
   * Find direct children of a branch
   */
  async findChildren(parentId: number, activeOnly = true, accessibleIds?: number[]) {
    try {
      const where = withNotDeleted<Prisma.BranchMasterWhereInput>({ parentId });

      if (activeOnly) {
        where.status = BranchStatus.ACTIVE;
      }

      this.applyAccessibleIdsFilter(where, accessibleIds);

      return await prisma.branchMaster.findMany({
        where,
        orderBy: { branchName: 'asc' },
      });
    } catch (error) {
      logger.error({ error }, 'Error finding branch children:');
      throw error;
    }
  }

  /**
   * Find root branches (no parent)
   */
  async findRootBranches(activeOnly = true, accessibleIds?: number[]) {
    try {
      const where = withNotDeleted<Prisma.BranchMasterWhereInput>(
        accessibleIds === undefined
          ? { parentId: null }
          : {
              OR: [{ parentId: null }, { parentId: { notIn: accessibleIds } }],
            }
      );

      if (activeOnly) {
        where.status = BranchStatus.ACTIVE;
      }

      this.applyAccessibleIdsFilter(where, accessibleIds);

      return await prisma.branchMaster.findMany({
        where,
        orderBy: { branchName: 'asc' },
      });
    } catch (error) {
      logger.error({ error }, 'Error finding root branches:');
      throw error;
    }
  }

  /**
   * Fetch branches for in-memory tree building
   */
  async findAllForTree(activeOnly = true, accessibleIds?: number[]) {
    try {
      const where = withNotDeleted<Prisma.BranchMasterWhereInput>({});
      if (activeOnly) {
        where.status = BranchStatus.ACTIVE;
      }

      this.applyAccessibleIdsFilter(where, accessibleIds);

      return await prisma.branchMaster.findMany({
        where,
        orderBy: { branchName: 'asc' },
      });
    } catch (error) {
      logger.error({ error }, 'Error finding branches for tree:');
      throw error;
    }
  }

  /**
   * Check if branch has children
   */
  async hasChildren(id: number): Promise<boolean> {
    try {
      const count = await prisma.branchMaster.count({
        where: withNotDeleted({ parentId: id }),
      });
      return count > 0;
    } catch (error) {
      logger.error({ error }, 'Error checking branch children:');
      throw error;
    }
  }

  /**
   * Find branch with users
   */
  async findWithUsers(id: number) {
    try {
      const branch = await prisma.branchMaster.findFirst({
        where: withNotDeleted({ id }),
        include: {
          users: true,
          userBranches: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                },
              },
            },
          },
        },
      });
      return branch;
    } catch (error) {
      logger.error({ error }, 'Error finding branch with users:');
      throw error;
    }
  }

  /**
   * Find active branches
   */
  async findActive(skip?: number, take?: number, accessibleIds?: number[]) {
    try {
      const where = withNotDeleted<Prisma.BranchMasterWhereInput>({
        status: BranchStatus.ACTIVE,
      });
      this.applyAccessibleIdsFilter(where, accessibleIds);

      return await prisma.branchMaster.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
      });
    } catch (error) {
      logger.error({ error }, 'Error finding active branches:');
      throw error;
    }
  }

  /**
   * Find branches with pagination
   */
  async findListWithPagination(page: number = 1, limit: number = 10, filter?: BranchListFilter) {
    try {
      const skip = (page - 1) * limit;
      const where = await this.buildListWhere(filter);
      const orderBy = resolveOrderBy(filter?.sortBy, filter?.sortOrder);

      const [data, total] = await Promise.all([
        prisma.branchMaster.findMany({
          where,
          skip,
          take: limit,
          include: {
            parent: {
              select: {
                id: true,
                branchName: true,
                branchCode: true,
              },
            },
            userBranches: {
              select: {
                id: true,
              },
            },
          },
          orderBy,
        }),
        prisma.branchMaster.count({ where }),
      ]);

      return {
        data,
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      };
    } catch (error) {
      logger.error({ error }, 'Error finding branches with pagination:');
      throw error;
    }
  }

  /**
   * Find all branches matching filters for Excel export (no pagination)
   */
  async findForExport(filter?: BranchListFilter): Promise<BranchWithRelations[]> {
    try {
      return await prisma.branchMaster.findMany({
        where: await this.buildListWhere(filter),
        include: {
          parent: {
            select: {
              id: true,
              branchName: true,
              branchCode: true,
            },
          },
          userBranches: {
            select: {
              id: true,
            },
          },
        },
        orderBy: resolveOrderBy(filter?.sortBy, filter?.sortOrder),
        take: 10_000,
      });
    } catch (error) {
      logger.error({ error }, 'Error finding branches for export:');
      throw error;
    }
  }

  /**
   * Create branch
   */
  async create(data: Prisma.BranchMasterCreateInput): Promise<BranchMaster> {
    try {
      return await prisma.branchMaster.create({ data });
    } catch (error) {
      logger.error({ error }, 'Error creating branch:');
      throw error;
    }
  }

  /**
   * Update branch
   */
  async update(id: number, data: Prisma.BranchMasterUpdateInput): Promise<BranchMaster> {
    try {
      return await prisma.branchMaster.update({
        where: { id },
        data,
      });
    } catch (error) {
      logger.error({ error }, 'Error updating branch:');
      throw error;
    }
  }

  /**
   * Soft delete branch by setting deleted_at
   */
  async softDeleteBranch(id: number): Promise<BranchMaster> {
    return super.softDelete(id);
  }

  /**
   * Count total non-deleted branches
   */
  async countTotal(): Promise<number> {
    try {
      return await prisma.branchMaster.count({ where: withNotDeleted({}) });
    } catch (error) {
      logger.error({ error }, 'Error counting branches:');
      throw error;
    }
  }

  /**
   * Get branch user count
   */
  async getUserCount(branchId: number): Promise<number> {
    try {
      return await prisma.userBranch.count({
        where: { branchId },
      });
    } catch (error) {
      logger.error({ error }, 'Error getting branch user count:');
      throw error;
    }
  }

  /**
   * Find branch ids created by a user (non-deleted only)
   */
  async findIdsCreatedByUser(userId: number): Promise<number[]> {
    try {
      const rows = await prisma.branchMaster.findMany({
        where: withNotDeleted({ createdBy: userId }),
        select: { id: true },
      });
      return rows.map((r) => r.id);
    } catch (error) {
      logger.error({ error }, 'Error finding branches created by user:');
      throw error;
    }
  }

  /**
   * Check if branch code exists
   */
  async codeExists(code: string, excludeBranchId?: number): Promise<boolean> {
    try {
      const where = withNotDeleted<Prisma.BranchMasterWhereInput>({
        branchCode: code,
        recordApprovalStatus: { not: RecordApprovalStatus.REJECTED },
      });

      if (excludeBranchId) {
        where.id = { not: excludeBranchId };
      }

      const branch = await prisma.branchMaster.findFirst({ where });
      return branch !== null;
    } catch (error) {
      logger.error({ error }, 'Error checking if branch code exists:');
      throw error;
    }
  }
}

/**
 * Singleton repository instance used across the application.
 */
const branchMasterRepository = new BranchRepository();

export default branchMasterRepository;
