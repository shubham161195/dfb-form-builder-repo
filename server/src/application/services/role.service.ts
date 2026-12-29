import { formatDate } from '@application/helpers/date.helper';
import { logger } from '@config/logger';
import { Role } from '@prisma/client';
import roleRepository from '@repositories/role.repository';
import userRepository from '@repositories/user.repository';
import { ApprovalEntityType, MenuRoute, RecordApprovalStatus } from '@application/constants';
import { CacheKeys } from '@constants/cache.constants';
import type { ApprovalActor, ApprovalMutationResult } from '@application/approval/approval.types';
import {
  approveEntityApprovalRequest,
  rejectEntityApprovalRequest,
  loadEntityListApprovalData,
  submitEntityCreateApproval,
  submitEntityUpdateApproval,
  submitEntityDeleteApproval,
} from '@application/helpers/approval.helper';
import type { PendingApprovalRowSource } from '@application/dtos/approval.dto';
import type { EntityActiveStatus } from '@application/helpers/status.helper';
import { toRoleStatusBoolean } from '@application/helpers/status.helper';
import {
  buildExportFilename,
  generateExcelBuffer,
} from '@application/helpers/excel-export.helper';
import {
  ROLE_EXPORT_COLUMNS,
  ExcelExportPayload,
} from '@application/helpers/excel-export.builder';
import type { RoleListFilter } from '@repositories/role.repository';
import {
  ApiPaginationMeta,
  buildPaginationMeta,
} from '@application/helpers/pagination.helper';
import {
  buildRoleListCacheKey,
  getRoleCache,
  invalidateRoleCache,
  setRoleCache,
} from '@application/helpers/role-cache.helper';
import type { ImportResultDTO } from '@application/dtos/data-import.dto';
import {
  assertImportHeaders,
  assertWithinImportLimits,
  buildImportTemplateBuffer,
  createEmptyImportResult,
  parseImportFile,
} from '@application/helpers/data-import.helper';
import { getErrorMessage } from '@interfaces/common.interface';

export const ROLE_IMPORT_COLUMNS = [
  { key: 'name', sample: 'Manager' },
  { key: 'description', sample: 'Branch manager' },
  { key: 'status', sample: 'active' },
];

interface RoleQueryOptions {
  page?: number;
  limit?: number;
  search?: string;
  status?: boolean;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
  includeApproval?: boolean;
  skipCache?: boolean;
}

interface PaginatedResult<T> {
  data: T[];
  pagination: ApiPaginationMeta;
}

type RoleCreatePayload = {
  name: string;
  description?: string | null;
  status?: boolean;
};

type RoleUpdatePayload = Partial<RoleCreatePayload>;

export interface RoleListResult {
  data: Role[];
  pagination: PaginatedResult<Role>['pagination'];
  pendingByEntityId: Map<number, PendingApprovalRowSource>;
  pendingCreates: PendingApprovalRowSource[];
}

export type RoleMutationResult = ApprovalMutationResult<Role>;

export type RoleExportOptions = RoleListFilter;

export interface RoleExportResult {
  buffer: Buffer;
  filename: string;
  rowCount: number;
}

/**
 * Role Service
 * Business logic for role CRUD, approval workflow, and import/export
 */
class RoleService {
  private async refreshRoleCache(): Promise<void> {
    try {
      await invalidateRoleCache();
    } catch (error) {
      logger.warn({ error }, 'Failed to invalidate role cache');
    }
  }

  private buildCreatePayload(data: RoleCreatePayload): Record<string, unknown> {
    return {
      name: data.name,
      description: data.description ?? null,
      status: data.status ?? true,
    };
  }

  private buildUpdatePayload(data: RoleUpdatePayload): Record<string, unknown> {
    return {
      name: data.name,
      description: data.description,
      status: data.status,
    };
  }

  private roleToSnapshot(role: Role): Record<string, unknown> {
    return {
      name: role.name,
      description: role.description,
      status: role.status,
    };
  }

  private async loadRole(entityId: number): Promise<Role> {
    const role = await roleRepository.findByIdUnscoped(entityId);
    if (!role) {
      throw new Error(`Role ${entityId} not found after approval`);
    }
    return role;
  }

  /**
   * Method to create a new role via the approval workflow.
   *
   * @param data
   * @param actor
   *
   * @returns applied or pending mutation result with the role record
   */
  async create(data: RoleCreatePayload, actor: ApprovalActor): Promise<RoleMutationResult> {
    try {
      const mutationResult = await submitEntityCreateApproval(
        {
          entityType: ApprovalEntityType.ROLE,
          menuRoute: MenuRoute.ROLES,
          actor,
          proposedData: this.buildCreatePayload(data),
        },
        (entityId) => this.loadRole(entityId)
      );

      if (mutationResult.kind === 'applied') {
        await this.refreshRoleCache();
        logger.info(`Role created: ${mutationResult.data.name} by user ${actor.userId}`);
      } else {
        logger.info(`Role create submitted for approval: ${data.name} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, 'Error creating role:');
      throw error;
    }
  }

  /**
   * Method to retrieve paginated roles with optional filters and approval metadata.
   *
   * @param options
   *
   * @returns paginated role list with pending approval data
   */
  async findAll(options: RoleQueryOptions = {}): Promise<RoleListResult> {
    try {
      const {
        page = 1,
        limit = 10,
        search,
        status,
        sortBy = 'name',
        sortOrder = 'ASC',
        includeApproval = true,
        skipCache = false,
      } = options;

      const listCacheKey = CacheKeys.roleList(
        buildRoleListCacheKey({ page, limit, search, status, sortBy, sortOrder })
      );

      if (!skipCache) {
        const cached = await getRoleCache<{
          data: Role[];
          pagination: PaginatedResult<Role>['pagination'];
        }>(listCacheKey);

        if (cached && !includeApproval) {
          const entityIds = cached.data.map((role) => role.id);
          const { pendingByEntityId, pendingCreates } = await loadEntityListApprovalData(
            ApprovalEntityType.ROLE,
            MenuRoute.ROLES,
            entityIds,
            includeApproval
          );

          const filteredPendingCreates =
            search && includeApproval
              ? pendingCreates.filter((request) => {
                  const proposed = (request.changes?.proposedData ?? {}) as Record<string, unknown>;
                  return String(proposed.name ?? '')
                    .toLowerCase()
                    .includes(search.toLowerCase());
                })
              : pendingCreates;

          return {
            data: cached.data,
            pendingByEntityId,
            pendingCreates: filteredPendingCreates,
            pagination: cached.pagination,
          };
        }
      }

      const { data, total } = await roleRepository.paginate(page, limit, {
        search,
        status,
        sortBy,
        sortOrder,
        includePendingApproval: includeApproval,
      });

      const entityIds = data.map((role) => role.id);
      const { pendingByEntityId, pendingCreates } = await loadEntityListApprovalData(
        ApprovalEntityType.ROLE,
        MenuRoute.ROLES,
        entityIds,
        includeApproval
      );

      const filteredPendingCreates =
        search && includeApproval
          ? pendingCreates.filter((request) => {
              const proposed = (request.changes?.proposedData ?? {}) as Record<string, unknown>;
              return String(proposed.name ?? '')
                .toLowerCase()
                .includes(search.toLowerCase());
            })
          : pendingCreates;

      const pagination = buildPaginationMeta(page, limit, total);
      const result = {
        data,
        pendingByEntityId,
        pendingCreates: filteredPendingCreates,
        pagination,
      };

      await setRoleCache(listCacheKey, {
        data: includeApproval
          ? data.filter((role) => role.recordApprovalStatus === RecordApprovalStatus.APPROVED)
          : data,
        pagination,
      });

      return result;
    } catch (error) {
      logger.error({ error }, 'Error fetching roles:');
      throw error;
    }
  }

  /**
   * Method to retrieve a single role by ID.
   *
   * @param id
   * @param skipCache
   *
   * @returns role record or null if not found
   */
  async findById(id: number, skipCache = false): Promise<Role | null> {
    try {
      const cacheKey = CacheKeys.roleById(id);

      if (!skipCache) {
        const cached = await getRoleCache<Role>(cacheKey);
        if (cached) {
          return cached;
        }
      }

      const role = await roleRepository.findById(id);
      if (role) {
        await setRoleCache(cacheKey, role);
      }

      return role;
    } catch (error) {
      logger.error({ error }, `Error fetching role with id ${id}:`);
      throw error;
    }
  }

  /**
   * Method to retrieve a single role by name.
   *
   * @param name
   * @param skipCache
   *
   * @returns role record or null if not found
   */
  async findByName(name: string, skipCache = false): Promise<Role | null> {
    try {
      const cacheKey = CacheKeys.roleByName(name);

      if (!skipCache) {
        const cached = await getRoleCache<Role>(cacheKey);
        if (cached) {
          return cached;
        }
      }

      const role = await roleRepository.findByName(name);
      if (role) {
        await setRoleCache(cacheKey, role);
      }

      return role;
    } catch (error) {
      logger.error({ error }, `Error fetching role with name ${name}:`);
      throw error;
    }
  }

  /**
   * Method to update an existing role via the approval workflow.
   *
   * @param id
   * @param data
   * @param actor
   *
   * @returns applied or pending mutation result, or null if role not found
   */
  async update(
    id: number,
    data: RoleUpdatePayload,
    actor: ApprovalActor
  ): Promise<RoleMutationResult | null> {
    try {
      const role = await roleRepository.findByIdIncludingInactive(id);
      if (!role) {
        return null;
      }

      const mutationResult = await submitEntityUpdateApproval(
        {
          entityType: ApprovalEntityType.ROLE,
          menuRoute: MenuRoute.ROLES,
          actor,
          entityId: id,
          entityVersion: BigInt(role.updatedAt),
          previousData: this.roleToSnapshot(role),
          proposedData: this.buildUpdatePayload(data),
        },
        (entityId) => this.loadRole(entityId)
      );

      if (mutationResult.kind === 'applied') {
        await this.refreshRoleCache();
        logger.info(`Role updated: ${mutationResult.data.name} by user ${actor.userId}`);
      } else {
        logger.info(`Role update submitted for approval: ${role.name} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error updating role with id ${id}:`);
      throw error;
    }
  }

  /**
   * Method to soft-delete a role via the approval workflow.
   *
   * @param id
   * @param actor
   *
   * @returns applied or pending mutation result, or null if role not found
   */
  async delete(id: number, actor: ApprovalActor): Promise<RoleMutationResult | null> {
    try {
      const role = await roleRepository.findByIdUnscoped(id);
      if (!role) {
        return null;
      }
      if (role.deletedAt != null) {
        throw new Error('Role is already deleted');
      }

      const hasAssignedUsers = await userRepository.hasUsersAssignedToRole(id);
      if (hasAssignedUsers) {
        throw new Error(
          'You cannot delete this role. First change the role of the assigned users, then try again.'
        );
      }

      const mutationResult = await submitEntityDeleteApproval(
        {
          entityType: ApprovalEntityType.ROLE,
          menuRoute: MenuRoute.ROLES,
          actor,
          entityId: id,
          entityVersion: BigInt(role.updatedAt),
          previousData: this.roleToSnapshot(role),
        },
        (entityId) => this.loadRole(entityId)
      );

      if (mutationResult.kind === 'applied') {
        await this.refreshRoleCache();
        logger.info(`Role deleted (soft): ${role.name} by user ${actor.userId}`);
      } else {
        logger.info(`Role delete submitted for approval: ${role.name} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error deleting role with id ${id}:`);
      throw error;
    }
  }

  /**
   * Method to retrieve all active roles.
   *
   * @param skipCache
   *
   * @returns list of active role records
   */
  async findAllActive(skipCache = false): Promise<Role[]> {
    try {
      const cacheKey = CacheKeys.roleActive();

      if (!skipCache) {
        const cached = await getRoleCache<Role[]>(cacheKey);
        if (cached) {
          return cached;
        }
      }

      const roles = await roleRepository.findActive();
      await setRoleCache(cacheKey, roles);
      return roles;
    } catch (error) {
      logger.error({ error }, 'Error fetching active roles:');
      throw error;
    }
  }

  async listActive(options: RoleQueryOptions = {}): Promise<{
    data: RoleListResult['data'];
    pagination: RoleListResult['pagination'];
  }> {
    try {
      const {
        page = 1,
        limit = 10,
        search,
        sortBy = 'name',
        sortOrder = 'ASC',
      } = options;

      const { data, total } = await roleRepository.paginate(page, limit, {
        search,
        status: true,
        sortBy,
        sortOrder,
        includePendingApproval: false,
      });

      return { data, pagination: buildPaginationMeta(page, limit, total) };
    } catch (error) {
      logger.error({ error }, 'Error listing active roles:');
      throw error;
    }
  }

  /**
   * Method to export roles to an Excel file with optional filters.
   *
   * @param options
   *
   * @returns Excel buffer, filename, and row count
   */
  async exportToExcel(options: RoleExportOptions = {}): Promise<RoleExportResult> {
    try {
      const roles = await roleRepository.findForExport(options);

      const rows = roles.map((role) => ({
        id: role.id,
        name: role.name,
        description: role.description ?? '',
        status: role.status ? 'Active' : 'Inactive',
        user_count: role.users?.length ?? 0,
        menu_permission_count: role.menus?.length ?? 0,
        created_at: formatDate(role.createdAt),
        updated_at: formatDate(role.updatedAt),
      }));

      const payload: ExcelExportPayload = {
        sheetName: 'Roles',
        columns: ROLE_EXPORT_COLUMNS,
        rows,
      };

      const buffer = await generateExcelBuffer(payload, 'role-excel-export.worker.js');

      logger.info(`Role export generated: ${rows.length} rows`);

      return {
        buffer,
        filename: buildExportFilename('roles-export'),
        rowCount: rows.length,
      };
    } catch (error) {
      logger.error({ error }, 'Error exporting roles to Excel:');
      throw error;
    }
  }

  /**
   * Method to check whether a role name already exists.
   *
   * @param name
   * @param excludeId
   *
   * @returns true if the name exists, otherwise false
   */
  async isNameExists(name: string, excludeId?: number): Promise<boolean> {
    try {
      return roleRepository.nameExists(name, excludeId);
    } catch (error) {
      logger.error({ error }, `Error checking role name ${name}:`);
      throw error;
    }
  }

  /**
   * Method to build a CSV or Excel import template for roles.
   *
   * @param format
   *
   * @returns template buffer with content type and filename
   */
  async getImportTemplate(format: 'csv' | 'xlsx' = 'csv') {
    return buildImportTemplateBuffer(ROLE_IMPORT_COLUMNS, format, 'roles');
  }

  /**
   * Method to import roles from a CSV or Excel file.
   *
   * @param buffer
   * @param filename
   * @param actor
   *
   * @returns import result with created, updated, pending, and failed counts
   */
  async importFromFile(
    buffer: Buffer,
    filename: string,
    actor: ApprovalActor
  ): Promise<ImportResultDTO> {
    assertWithinImportLimits(buffer.length, 0);
    const rows = await parseImportFile(buffer, filename);
    assertWithinImportLimits(buffer.length, rows.length);
    assertImportHeaders(rows, ROLE_IMPORT_COLUMNS.map(({ key }) => key));
    const result = createEmptyImportResult(rows.length);
    const seen = new Set<string>();

    for (let index = 0; index < rows.length; index++) {
      try {
        const name = String(rows[index].name || '').trim();
        if (!name) throw new Error('name is required');
        const key = name.toLowerCase();
        if (seen.has(key)) throw new Error(`Duplicate role name in file: ${name}`);
        seen.add(key);
        const statusRaw = String(rows[index].status || 'active').trim().toLowerCase();
        const payload = {
          name,
          description: String(rows[index].description || '').trim() || null,
          status: !['inactive', 'false', '0', 'no'].includes(statusRaw),
        };
        const existing = await roleRepository.findByNameForImport(name);
        const mutation = existing
          ? await this.update(existing.id, payload, actor)
          : await this.create(payload, actor);
        if (!mutation) throw new Error(`Role not found for update: ${name}`);
        if (mutation.kind === 'pending') result.pending++;
        else if (existing) result.updated++;
        else result.created++;
      } catch (error) {
        result.failed++;
        result.errors.push({ row: index + 1, message: getErrorMessage(error) || 'Import row failed' });
      }
    }
    return result;
  }

  /**
   * Method to update a role's active/inactive status via the approval workflow.
   *
   * @param id
   * @param status
   * @param actor
   *
   * @returns applied or pending mutation result, or null if role not found
   */
  async updateStatus(
    id: number,
    status: EntityActiveStatus,
    actor: ApprovalActor
  ): Promise<RoleMutationResult | null> {
    try {
      const role = await roleRepository.findByIdIncludingInactive(id);
      if (!role) {
        return null;
      }

      const nextStatus = toRoleStatusBoolean(status);
      if (role.status === nextStatus) {
        return { kind: 'applied', data: role };
      }

      const mutationResult = await submitEntityUpdateApproval(
        {
          entityType: ApprovalEntityType.ROLE,
          menuRoute: MenuRoute.ROLES,
          actor,
          entityId: id,
          entityVersion: BigInt(role.updatedAt),
          previousData: this.roleToSnapshot(role),
          proposedData: { status: nextStatus },
        },
        (entityId) => this.loadRole(entityId)
      );

      if (mutationResult.kind === 'applied') {
        await this.refreshRoleCache();
        logger.info(`Role status updated: ${role.name} -> ${status} by user ${actor.userId}`);
      } else {
        logger.info(`Role status update submitted for approval: ${role.name} by user ${actor.userId}`);
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error updating role status with id ${id}:`);
      throw error;
    }
  }

  /**
   * Method to approve a pending role approval request.
   *
   * @param requestId
   * @param actor
   * @param comment
   *
   * @returns the approved approval request record
   */
  async approveApprovalRequest(requestId: number, actor: ApprovalActor, comment?: string) {
    const request = await approveEntityApprovalRequest(
      requestId,
      ApprovalEntityType.ROLE,
      'role',
      actor,
      comment
    );

    await this.refreshRoleCache();

    return request;
  }

  /**
   * Method to reject a pending role approval request.
   *
   * @param requestId
   * @param actor
   * @param reason
   *
   * @returns the rejected approval request record
   */
  async rejectApprovalRequest(requestId: number, actor: ApprovalActor, reason?: string) {
    const request = await rejectEntityApprovalRequest(
      requestId,
      ApprovalEntityType.ROLE,
      'role',
      actor,
      reason
    );

    await this.refreshRoleCache();

    return request;
  }
}

export default new RoleService();
