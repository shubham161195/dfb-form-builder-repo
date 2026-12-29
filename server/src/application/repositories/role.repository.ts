/**
 * Role Repository
 * Data access layer for roles and menu permission assignments.
 */

import { BaseRepository } from './base.repository';
import prisma from '../databases/prisma/prisma.client';
import { Role, Prisma } from '@prisma/client';
import { logger } from '@config/logger';
import { withNotDeleted } from './soft-delete.helper';
import {
  withApprovedOnly,
  withApprovedOrPending,
} from '@application/helpers/record-approval.helper';
import { RecordApprovalStatus } from '@application/constants';
import { buildSearchOrFromJson } from '@helpers/search-config.helper';

const SEARCH_CONFIG_KEY = 'search/role-search.json';
const FALLBACK_SEARCH_FIELDS = ['name', 'description'] as const;
const SEARCH_FIELD_ALLOWLIST = ['name', 'description'] as const;

/** Maps API sort fields to Prisma order-by columns */
const SORT_FIELD_MAP: Record<string, keyof Prisma.RoleOrderByWithRelationInput> = {
  id: 'id',
  name: 'name',
  createdAt: 'createdAt',
  created_at: 'createdAt',
  updatedAt: 'updatedAt',
  updated_at: 'updatedAt',
};

export type RoleListFilter = {
  search?: string;
  status?: boolean;
  sortBy?: string;
  sortOrder?: string;
  includePendingApproval?: boolean;
};

type RoleWithRelations = Role & {
  users?: { id: number; name: string; email: string }[];
  menus?: { id: number; menuId: number }[];
};

/** Resolve list sort options into a Prisma order-by clause */
function resolveOrderBy(sortBy?: string, sortOrder?: string): Prisma.RoleOrderByWithRelationInput {
  const order = (sortOrder?.toLowerCase() === 'desc' ? 'desc' : 'asc') as Prisma.SortOrder;
  const field = sortBy ? SORT_FIELD_MAP[sortBy] : undefined;
  return field ? { [field]: order } : { createdAt: 'desc' };
}

/** Repository for role CRUD and permission management */
export class RoleRepository extends BaseRepository<Role> {
  /** Initialize repository against the role Prisma model */
  constructor() {
    super('role');
  }

  private async buildListWhere(filter?: RoleListFilter): Promise<Prisma.RoleWhereInput> {
    const where = filter?.includePendingApproval
      ? withApprovedOrPending<Prisma.RoleWhereInput>({})
      : withApprovedOnly<Prisma.RoleWhereInput>({});

    if (filter?.search) {
      where.OR = await buildSearchOrFromJson<Prisma.RoleWhereInput>({
        configKey: SEARCH_CONFIG_KEY,
        fallbackFields: FALLBACK_SEARCH_FIELDS,
        allowlist: SEARCH_FIELD_ALLOWLIST,
        search: filter.search,
      });
    }

    if (filter?.status !== undefined) {
      where.status = filter.status;
    }

    return where;
  }

  /**
   * Find role by ID
   *
   * @param id
   * @param options
   *
   * @returns role record or null if not found
   */
  async findById(id: number | string, options?: any): Promise<Role | null> {
    try {
      const role = await prisma.role.findFirst({
        where: withNotDeleted({
          id: typeof id === 'string' ? parseInt(id) : id,
          status: true,
        }),
        ...(options?.select ? { select: options.select } : {}),
        ...(options?.include ? { include: options.include } : {}),
      });
      return role;
    } catch (error) {
      logger.error({ error }, 'Error finding role by ID:');
      throw error;
    }
  }

  /**
   * Find role by ID including inactive but not deleted roles.
   *
   * @param id
   *
   * @returns role record or null if not found
   */
  async findByIdIncludingInactive(id: number | string): Promise<Role | null> {
    const roleId = typeof id === 'string' ? parseInt(id, 10) : id;
    if (!Number.isInteger(roleId) || roleId <= 0) {
      return null;
    }

    try {
      const role = await prisma.role.findUnique({ where: { id: roleId } });
      if (!role || role.deletedAt != null) {
        return null;
      }
      return role;
    } catch (error) {
      logger.error({ error }, 'Error finding role by ID including inactive:');
      throw error;
    }
  }

  /**
   * Find role by ID without soft-delete or approval filters.
   *
   * @param id
   *
   * @returns role record or null if not found
   */
  async findByIdUnscoped(id: number): Promise<Role | null> {
    try {
      return await prisma.role.findUnique({ where: { id } });
    } catch (error) {
      logger.error({ error }, 'Error finding role by ID unscoped:');
      throw error;
    }
  }

  /**
   * Find role by name with menu permissions.
   *
   * @param name
   *
   * @returns role record or null if not found
   */
  async findByName(name: string): Promise<Role | null> {
    try {
      const role = await prisma.role.findFirst({
        where: withNotDeleted({ name, status: true }),
        include: {
          menus: {
            include: {
              menu: true,
            },
          },
        },
      });
      return role;
    } catch (error) {
      logger.error({ error }, 'Error finding role by name:');
      throw error;
    }
  }

  /**
   * Find role by name for import upsert, including soft-deleted rows.
   *
   * @param name
   *
   * @returns role record or null if not found
   */
  async findByNameForImport(name: string): Promise<Role | null> {
    return prisma.role.findFirst({
      where: {
        name,
        recordApprovalStatus: { not: RecordApprovalStatus.REJECTED },
      },
      orderBy: { deletedAt: 'asc' },
    });
  }

  /**
   * Resolve role names for a set of role IDs.
   *
   * @param ids
   *
   * @returns map of role ID to role name
   */
  async findNamesByIds(ids: number[]): Promise<Map<number, string>> {
    if (ids.length === 0) {
      return new Map();
    }

    try {
      const roles = await prisma.role.findMany({
        where: withNotDeleted({ id: { in: ids } }),
        select: { id: true, name: true },
      });
      return new Map(roles.map((role) => [role.id, role.name]));
    } catch (error) {
      logger.error({ error }, 'Error finding role names by ids:');
      throw error;
    }
  }

  /**
   * Find role with all permissions
   */
  async findWithPermissions(id: number) {
    try {
      const role = await prisma.role.findFirst({
        where: withNotDeleted({ id, status: true }),
        include: {
          menus: {
            include: {
              menu: {
                include: {
                  children: true,
                },
              },
            },
          },
          users: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      });
      return role;
    } catch (error) {
      logger.error({ error }, 'Error finding role with permissions:');
      throw error;
    }
  }

  /**
   * Find active roles
   */
  async findActive(skip?: number, take?: number) {
    try {
      return await prisma.role.findMany({
        where: withNotDeleted({ status: true }),
        skip,
        take,
        include: {
          users: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      });
    } catch (error) {
      logger.error({ error }, 'Error finding active roles:');
      throw error;
    }
  }

  /**
   * Find roles with pagination
   */
  async paginate(page: number = 1, limit: number = 10, filter?: RoleListFilter) {
    try {
      const skip = (page - 1) * limit;
      const where = await this.buildListWhere(filter);
      const orderBy = resolveOrderBy(filter?.sortBy, filter?.sortOrder);

      const [data, total] = await Promise.all([
        prisma.role.findMany({
          where,
          skip,
          take: limit,
          include: {
            users: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
            menus: {
              select: {
                id: true,
                menuId: true,
              },
            },
          },
          orderBy,
        }),
        prisma.role.count({ where }),
      ]);

      return {
        data,
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      };
    } catch (error) {
      logger.error({ error }, 'Error finding roles with pagination:');
      throw error;
    }
  }

  /**
   * Find all roles matching filters for Excel export (no pagination)
   */
  async findForExport(filter?: RoleListFilter): Promise<RoleWithRelations[]> {
    try {
      return await prisma.role.findMany({
        where: await this.buildListWhere(filter),
        include: {
          users: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          menus: {
            select: {
              id: true,
              menuId: true,
            },
          },
        },
        orderBy: resolveOrderBy(filter?.sortBy, filter?.sortOrder),
        take: 10_000,
      });
    } catch (error) {
      logger.error({ error }, 'Error finding roles for export:');
      throw error;
    }
  }

  /**
   * Create role
   */
  async create(data: Prisma.RoleCreateInput): Promise<Role> {
    try {
      return await prisma.role.create({ data });
    } catch (error) {
      logger.error({ error }, 'Error creating role:');
      throw error;
    }
  }

  /**
   * Update role
   */
  async update(id: number, data: Prisma.RoleUpdateInput): Promise<Role> {
    try {
      return await prisma.role.update({
        where: { id },
        data,
      });
    } catch (error) {
      logger.error({ error }, 'Error updating role:');
      throw error;
    }
  }

  /**
   * Soft delete role by setting deleted_at
   */
  async softDeleteRole(id: number): Promise<Role> {
    return super.softDelete(id);
  }

  /**
   * Restore role
   */
  async restore(id: number): Promise<Role> {
    try {
      return await prisma.role.update({
        where: { id },
        data: { status: true, deletedAt: null },
      });
    } catch (error) {
      logger.error({ error }, 'Error restoring role:');
      throw error;
    }
  }

  /**
   * Assign menus with permissions to role
   */
  async assignMenuPermissions(
    roleId: number,
    menuPermissions: Array<{
      menuId: number;
      canView?: boolean;
      canAdd?: boolean;
      canEdit?: boolean;
      canDelete?: boolean;
      canExport?: boolean;
      canStatus?: boolean;
      canApproval?: boolean;
      canImport?: boolean;
    }>
  ): Promise<void> {
    try {
      await prisma.roleMenuPermission.deleteMany({
        where: { roleId },
      });

      const data = menuPermissions.map((perm) => ({
        roleId,
        menuId: perm.menuId,
        canView: perm.canView || false,
        canAdd: perm.canAdd || false,
        canEdit: perm.canEdit || false,
        canDelete: perm.canDelete || false,
        canExport: perm.canExport || false,
        canStatus: perm.canStatus || false,
        canApproval: perm.canApproval || false,
        canImport: perm.canImport || false,
      }));

      await prisma.roleMenuPermission.createMany({ data });
    } catch (error) {
      logger.error({ error }, 'Error assigning menu permissions to role:');
      throw error;
    }
  }

  /**
   * Get role menu permissions
   */
  async getRoleMenuPermissions(roleId: number) {
    try {
      return await prisma.roleMenuPermission.findMany({
        where: { roleId },
        include: {
          menu: true,
        },
      });
    } catch (error) {
      logger.error({ error }, 'Error getting role menu permissions:');
      throw error;
    }
  }

  /**
   * Count total non-deleted roles
   */
  async countTotal(): Promise<number> {
    try {
      return await prisma.role.count({ where: withNotDeleted({}) });
    } catch (error) {
      logger.error({ error }, 'Error counting roles:');
      throw error;
    }
  }

  /**
   * Check whether a role name already exists
   */
  async nameExists(name: string, excludeRoleId?: number): Promise<boolean> {
    try {
      const where = withNotDeleted<Prisma.RoleWhereInput>({
        name,
        recordApprovalStatus: { not: RecordApprovalStatus.REJECTED },
      });
      if (excludeRoleId) {
        where.id = { not: excludeRoleId };
      }
      const role = await prisma.role.findFirst({ where });
      return role !== null;
    } catch (error) {
      logger.error({ error }, 'Error checking if role name exists:');
      throw error;
    }
  }
}

/**
 * Singleton repository instance used across the application.
 */
const roleRepository = new RoleRepository();

export default roleRepository;
