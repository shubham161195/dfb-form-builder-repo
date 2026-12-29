/**
 * User Repository
 * Data access layer for user accounts, authentication, and branch assignments.
 */

import { BaseRepository } from './base.repository';
import prisma from '../databases/prisma/prisma.client';
import { UserMaster, Prisma } from '@prisma/client';
import { UserStatus } from '@application/databases/prisma/sqlite-enums';
import { logger } from '@config/logger';
import { withNotDeleted } from './soft-delete.helper';
import { unixTimestamp } from '@application/helpers/date.helper';
import {
  withApprovedOnly,
  withApprovedOrPending,
} from '@application/helpers/record-approval.helper';
import { RecordApprovalStatus } from '@application/constants';
import { withTransaction } from '@helpers/db-transaction.helper';
import { buildSearchOrFromJson } from '@helpers/search-config.helper';

const USER_SEARCH_CONFIG_KEY = 'search/user-search.json';
const FALLBACK_USER_SEARCH_FIELDS = ['name', 'email', 'mobile'] as const;
const USER_SEARCH_FIELD_ALLOWLIST = ['name', 'email', 'mobile', 'mobileNo2', 'remarks'] as const;

/** Default relations loaded with user queries */
const userRelationsInclude = {
  role: true,
  primaryBranch: true,
  primaryShift: true,
  branches: {
    include: {
      branch: true,
    },
  },
} as const;

/** Maps API sort fields to Prisma order-by columns */
const SORT_FIELD_MAP: Record<string, keyof Prisma.UserMasterOrderByWithRelationInput> = {
  id: 'id',
  name: 'name',
  email: 'email',
  createdAt: 'createdAt',
  created_at: 'createdAt',
  updatedAt: 'updatedAt',
  updated_at: 'updatedAt',
};

/** Normalize API status values to Prisma user status enum */
function normalizeUserStatus(status: string): UserStatus | undefined {
  const normalized = status.trim().toUpperCase();
  if (normalized in UserStatus) {
    return normalized as UserStatus;
  }
  return undefined;
}

/** Resolve list sort options into a Prisma order-by clause */
function resolveOrderBy(
  sortBy?: string,
  sortOrder?: string
): Prisma.UserMasterOrderByWithRelationInput {
  const order = (sortOrder?.toLowerCase() === 'desc' ? 'desc' : 'asc') as Prisma.SortOrder;
  const field = sortBy ? SORT_FIELD_MAP[sortBy] : undefined;
  return field ? { [field]: order } : { createdAt: 'desc' };
}

export type UserListFilter = {
  search?: string;
  status?: UserStatus | string;
  roleId?: number;
  branchId?: number;
  accessibleIds?: number[];
  sortBy?: string;
  sortOrder?: string;
  includePendingApproval?: boolean;
};

type UserWithRelations = UserMaster & {
  role?: { id: number; name: string } | null;
  primaryBranch?: { id: number; branchName: string } | null;
  primaryShift?: { id: number; name: string } | null;
  branches?: { id: number; branchId: number; branch?: { branchName: string } }[];
};

/** Repository for user CRUD, auth lookups, and branch mapping */
export class UserRepository extends BaseRepository<UserMaster> {
  /** Initialize repository against the userMaster Prisma model */
  constructor() {
    super('userMaster');
  }

  private async buildListWhere(filter?: UserListFilter): Promise<Prisma.UserMasterWhereInput> {
    const where = filter?.includePendingApproval
      ? withApprovedOrPending<Prisma.UserMasterWhereInput>({})
      : withApprovedOnly<Prisma.UserMasterWhereInput>({});

    if (filter?.search) {
      where.OR = await buildSearchOrFromJson<Prisma.UserMasterWhereInput>({
        configKey: USER_SEARCH_CONFIG_KEY,
        fallbackFields: FALLBACK_USER_SEARCH_FIELDS,
        allowlist: USER_SEARCH_FIELD_ALLOWLIST,
        search: filter.search,
      });
    }

    if (filter?.status) {
      const normalizedStatus = normalizeUserStatus(String(filter.status));
      if (normalizedStatus && normalizedStatus !== UserStatus.DELETED) {
        where.status = normalizedStatus;
      }
    }

    if (filter?.roleId) {
      where.roleId = filter.roleId;
    }

    if (filter?.branchId) {
      where.branchId = filter.branchId;
    }

    this.applyAccessibleBranchOverlapFilter(where, filter?.accessibleIds);

    return where;
  }

  private applyAccessibleBranchOverlapFilter(
    where: Prisma.UserMasterWhereInput,
    accessibleIds?: number[]
  ): void {
    if (accessibleIds === undefined) {
      return;
    }

    const overlap: Prisma.UserMasterWhereInput =
      accessibleIds.length === 0
        ? { id: { equals: -1 } }
        : {
            OR: [
              { branchId: { in: accessibleIds } },
              { branches: { some: { branchId: { in: accessibleIds } } } },
            ],
          };

    const existingAnd = where.AND ? (Array.isArray(where.AND) ? where.AND : [where.AND]) : [];
    where.AND = [...existingAnd, overlap];
  }

  /**
   * Find user by email
   *
   * @param email
   *
   * @returns user record or null if not found
   */
  async findByEmail(email: string): Promise<UserMaster | null> {
    try {
      const user = await prisma.userMaster.findFirst({
        where: withNotDeleted({ email: email.toLowerCase() }),
      });
      return user;
    } catch (error) {
      logger.error({ error }, 'Error finding user by email:');
      throw error;
    }
  }

  /**
   * Find user by email for import upsert, including soft-deleted rows.
   *
   * @param email
   *
   * @returns user record or null if not found
   */
  async findByEmailForImport(email: string): Promise<UserMaster | null> {
    return prisma.userMaster.findFirst({
      where: {
        email: email.toLowerCase(),
        recordApprovalStatus: { not: RecordApprovalStatus.REJECTED },
      },
      orderBy: { deletedAt: 'asc' },
    });
  }

  /**
   * Find user by email with password (for authentication)
   */
  async findByEmailWithPassword(email: string) {
    try {
      const user = await prisma.userMaster.findFirst({
        where: withNotDeleted({ email: email.toLowerCase() }),
        include: {
          role: true,
        },
      });
      return user;
    } catch (error) {
      logger.error({ error }, 'Error finding user by email with password:');
      throw error;
    }
  }

  /**
   * Find user by ID with password (for authentication)
   */
  async findByIdWithPassword(id: number): Promise<UserMaster | null> {
    try {
      const user = await prisma.userMaster.findUnique({
        where: { id },
      });
      if (!user || user.deletedAt != null) {
        return null;
      }
      return user;
    } catch (error) {
      logger.error({ error }, 'Error finding user by ID with password:');
      throw error;
    }
  }

  /**
   * Resolve the active role name assigned to a user (live DB lookup for RBAC).
   */
  async resolveActiveRoleNameByUserId(userId: number): Promise<string | undefined> {
    try {
      const user = await prisma.userMaster.findFirst({
        where: withNotDeleted({ id: userId }),
        select: {
          role: {
            select: {
              name: true,
              status: true,
              deletedAt: true,
            },
          },
        },
      });

      if (!user?.role || user.role.deletedAt != null || !user.role.status) {
        return undefined;
      }

      return user.role.name;
    } catch (error) {
      logger.error({ error }, 'Error resolving active role name for user:');
      throw error;
    }
  }

  /**
   * Find user by ID with role and branch details
   */
  async findById(id: number) {
    try {
      const user = await prisma.userMaster.findFirst({
        where: withNotDeleted({ id }),
        include: userRelationsInclude,
      });
      return user;
    } catch (error) {
      logger.error({ error }, 'Error finding user by ID:');
      throw error;
    }
  }

  /**
   * Find user by ID for status update, including inactive but not deleted users.
   *
   * @param id
   *
   * @returns user with relations or null if not found
   */
  async findByIdForStatusUpdate(id: number) {
    try {
      const user = await prisma.userMaster.findUnique({
        where: { id },
        include: userRelationsInclude,
      });
      if (!user || user.deletedAt != null) {
        return null;
      }
      return user;
    } catch (error) {
      logger.error({ error }, 'Error finding user by ID for status update:');
      throw error;
    }
  }

  /**
   * Find user by ID without soft-delete or approval filters.
   *
   * @param id
   *
   * @returns user with relations or null if not found
   */
  async findByIdUnscoped(id: number) {
    try {
      return await prisma.userMaster.findUnique({
        where: { id },
        include: userRelationsInclude,
      });
    } catch (error) {
      logger.error({ error }, 'Error finding user by ID unscoped:');
      throw error;
    }
  }

  /**
   * Find user by ID including soft-deleted records.
   *
   * @param id
   *
   * @returns user with relations or null if not found
   */
  async findByIdIncludingDeleted(id: number) {
    return this.findByIdUnscoped(id);
  }

  /**
   * Find user by mobile
   */
  async findByMobile(mobile: string): Promise<UserMaster | null> {
    try {
      return await prisma.userMaster.findFirst({
        where: withNotDeleted({ mobile }),
      });
    } catch (error) {
      logger.error({ error }, 'Error finding user by mobile:');
      throw error;
    }
  }

  /**
   * Update user password
   */
  async updatePassword(userId: number, hashedPassword: string): Promise<boolean> {
    try {
      const result = await prisma.userMaster.update({
        where: { id: userId },
        data: { password: hashedPassword },
      });
      return result !== null;
    } catch (error) {
      logger.error({ error }, 'Error updating user password:');
      throw error;
    }
  }

  /**
   * Update user last login timestamp
   */
  async updateLastLogin(userId: number): Promise<UserMaster> {
    try {
      return await prisma.userMaster.update({
        where: { id: userId },
        data: { lastLogin: unixTimestamp() },
      });
    } catch (error) {
      logger.error({ error }, 'Error updating user last login:');
      throw error;
    }
  }

  /**
   * Find users by role
   */
  async findByRoleId(roleId: number, status?: UserStatus) {
    try {
      const where = withNotDeleted<Prisma.UserMasterWhereInput>({ roleId });
      if (status && status !== UserStatus.DELETED) {
        where.status = status;
      }

      return await prisma.userMaster.findMany({
        where,
        include: userRelationsInclude,
      });
    } catch (error) {
      logger.error({ error }, 'Error finding users by role:');
      throw error;
    }
  }

  /**
   * Returns true when at least one non-deleted user is assigned to the role.
   */
  async hasUsersAssignedToRole(roleId: number): Promise<boolean> {
    try {
      const count = await prisma.userMaster.count({
        where: withNotDeleted({ roleId }),
      });
      return count > 0;
    } catch (error) {
      logger.error({ error }, 'Error checking users assigned to role:');
      throw error;
    }
  }

  /**
   * Find users by branch
   */
  async findByBranchId(branchId: number, status?: UserStatus) {
    try {
      const where = withNotDeleted<Prisma.UserMasterWhereInput>({ branchId });
      if (status && status !== UserStatus.DELETED) {
        where.status = status;
      }

      return await prisma.userMaster.findMany({
        where,
        include: userRelationsInclude,
      });
    } catch (error) {
      logger.error({ error }, 'Error finding users by branch:');
      throw error;
    }
  }

  /**
   * Find users by status
   */
  async findByStatus(status: UserStatus) {
    try {
      const where = withNotDeleted<Prisma.UserMasterWhereInput>({});
      if (status !== UserStatus.DELETED) {
        where.status = status;
      }

      return await prisma.userMaster.findMany({
        where,
        include: userRelationsInclude,
      });
    } catch (error) {
      logger.error({ error }, 'Error finding users by status:');
      throw error;
    }
  }

  /**
   * Find users with pagination
   */
  async findWithPagination(page: number = 1, limit: number = 10, filter?: UserListFilter) {
    try {
      const skip = (page - 1) * limit;
      const where = await this.buildListWhere(filter);
      const orderBy = resolveOrderBy(filter?.sortBy, filter?.sortOrder);

      const [data, total] = await Promise.all([
        prisma.userMaster.findMany({
          where,
          skip,
          take: limit,
          include: userRelationsInclude,
          orderBy,
        }),
        prisma.userMaster.count({ where }),
      ]);

      return {
        data,
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      };
    } catch (error) {
      logger.error({ error }, 'Error finding users with pagination:');
      throw error;
    }
  }

  /**
   * Find all users matching filters for Excel export (no pagination)
   */
  async findForExport(filter?: UserListFilter): Promise<UserWithRelations[]> {
    try {
      return await prisma.userMaster.findMany({
        where: await this.buildListWhere(filter),
        include: userRelationsInclude,
        orderBy: resolveOrderBy(filter?.sortBy, filter?.sortOrder),
        take: 10_000,
      });
    } catch (error) {
      logger.error({ error }, 'Error finding users for export:');
      throw error;
    }
  }

  /**
   * Create user
   */
  async create(data: Prisma.UserMasterCreateInput, branchIds?: number[]): Promise<UserMaster> {
    try {
      const payload = {
        ...data,
        email: data.email.toLowerCase(),
      };

      if (branchIds === undefined) {
        return await prisma.userMaster.create({ data: payload });
      }

      return await withTransaction(
        {
          module: 'user',
          action: 'USER_CREATE_WITH_BRANCHES',
          entityType: 'USER',
          data: { branchCount: branchIds.length },
        },
        async (tx) => {
          const user = await tx.userMaster.create({ data: payload });

          if (branchIds.length > 0) {
            await tx.userBranch.createMany({
              data: branchIds.map((branchId) => ({ userId: user.id, branchId })),
            });
          }

          return user;
        }
      );
    } catch (error) {
      logger.error({ error }, 'Error creating user:');
      throw error;
    }
  }

  /**
   * Update user
   */
  async update(
    id: number,
    data: Prisma.UserMasterUpdateInput,
    branchIds?: number[]
  ): Promise<UserMaster> {
    try {
      const payload = {
        ...data,
        email: data.email ? (data.email as string).toLowerCase() : undefined,
      };

      if (branchIds === undefined) {
        return await prisma.userMaster.update({
          where: { id },
          data: payload,
        });
      }

      return await withTransaction(
        {
          module: 'user',
          action: 'USER_UPDATE_WITH_BRANCHES',
          entityType: 'USER',
          entityId: id,
          data: { branchCount: branchIds.length },
        },
        async (tx) => {
          const user = await tx.userMaster.update({
            where: { id },
            data: payload,
          });

          await tx.userBranch.deleteMany({ where: { userId: id } });

          if (branchIds.length > 0) {
            await tx.userBranch.createMany({
              data: branchIds.map((branchId) => ({ userId: id, branchId })),
            });
          }

          return user;
        }
      );
    } catch (error) {
      logger.error({ error }, 'Error updating user:');
      throw error;
    }
  }

  /**
   * Soft delete user by setting deleted_at
   */
  async softDeleteUser(id: number): Promise<UserMaster> {
    return super.softDelete(id);
  }

  /**
   * Restore deleted user
   */
  async restore(id: number, status: UserStatus = UserStatus.ACTIVE): Promise<UserMaster> {
    try {
      return await prisma.userMaster.update({
        where: { id },
        data: { status, deletedAt: null },
      });
    } catch (error) {
      logger.error({ error }, 'Error restoring user:');
      throw error;
    }
  }

  /**
   * Assign branches to user
   */
  async assignBranches(userId: number, branchIds: number[]): Promise<void> {
    try {
      // Delete existing branches
      await prisma.userBranch.deleteMany({
        where: { userId },
      });

      // Create new branches
      const data = branchIds.map((branchId) => ({
        userId,
        branchId,
      }));

      await prisma.userBranch.createMany({
        data,
      });
    } catch (error) {
      logger.error({ error }, 'Error assigning branches to user:');
      throw error;
    }
  }

  /**
   * Ensure a user has access to a branch (additive; does not replace existing assignments)
   */
  async ensureUserBranch(userId: number, branchId: number): Promise<void> {
    try {
      await prisma.userBranch.createMany({
        data: [{ userId, branchId }],
        skipDuplicates: true,
      });
    } catch (error) {
      logger.error({ error }, 'Error ensuring user branch assignment:');
      throw error;
    }
  }

  /**
   * Get user branches
   */
  async getUserBranches(userId: number) {
    try {
      return await prisma.userBranch.findMany({
        where: { userId },
        include: {
          branch: true,
        },
      });
    } catch (error) {
      logger.error({ error }, 'Error getting user branches:');
      throw error;
    }
  }

  /**
   * Check if email exists
   */
  async emailExists(email: string, excludeUserId?: number): Promise<boolean> {
    try {
      const where = withNotDeleted<Prisma.UserMasterWhereInput>({
        email: email.toLowerCase(),
        recordApprovalStatus: { not: RecordApprovalStatus.REJECTED },
      });

      if (excludeUserId) {
        where.id = { not: excludeUserId };
      }

      const user = await prisma.userMaster.findFirst({ where });
      return user !== null;
    } catch (error) {
      logger.error({ error }, 'Error checking if email exists:');
      throw error;
    }
  }

  /**
   * Check if mobile exists
   */
  async mobileExists(mobile: string, excludeUserId?: number): Promise<boolean> {
    try {
      const where = withNotDeleted<Prisma.UserMasterWhereInput>({
        mobile,
        recordApprovalStatus: { not: RecordApprovalStatus.REJECTED },
      });

      if (excludeUserId) {
        where.id = { not: excludeUserId };
      }

      const user = await prisma.userMaster.findFirst({ where });
      return user !== null;
    } catch (error) {
      logger.error({ error }, 'Error checking if mobile exists:');
      throw error;
    }
  }
}

/**
 * Singleton repository instance used across the application.
 */
const userRepository = new UserRepository();

export default userRepository;
