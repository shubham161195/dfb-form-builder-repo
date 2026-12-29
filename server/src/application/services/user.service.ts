'use strict';

import { formatDate } from '@application/helpers/date.helper';

import { logger } from '@config/logger';
import { maskEmail } from '@application/utils/pii.util';
import type { UserMasterWithRelations } from '@application/databases/prisma/prisma.types';
import type { ApprovalActor, ApprovalMutationResult } from '@application/approval/approval.types';
import {
  ApprovalAction,
  ApprovalEntityType,
  MenuRoute,
  RecordApprovalStatus,
} from '@application/constants';
import { CacheKeys } from '@constants/cache.constants';
import { ApprovalError } from '@application/approval/approval.errors';
import {
  mapSubmitResultToMutationResult,
  collectUserApprovalLookupIds,
  submitEntityDeleteApproval,
  loadEntityListApprovalData,
} from '@application/helpers/approval.helper';
import type { UserApprovalLookupMaps } from '@application/helpers/approval.helper';
import { Prisma } from '@prisma/client';
import { UserStatus as PrismaUserStatus } from '@application/databases/prisma/sqlite-enums';
import userRepository from '@repositories/user.repository';
import approvalRequestRepository from '@repositories/approval-request.repository';
import roleRepository from '@repositories/role.repository';
import branchMasterRepository from '@repositories/branch-master.repository';
import fileMetadataRepository from '@repositories/file-metadata.repository';
import shiftMasterRepository from '@repositories/shift-master.repository';
import approvalOrchestratorService from '@services/approval-orchestrator.service';
import type { EntityActiveStatus } from '@application/helpers/status.helper';
import { toUserStatus } from '@application/helpers/status.helper';
import { buildExportFilename, generateExcelBuffer } from '@application/helpers/excel-export.helper';
import { USER_EXPORT_COLUMNS, ExcelExportPayload } from '@application/helpers/excel-export.builder';
import type { UserListFilter } from '@repositories/user.repository';
import { ApiPaginationMeta, buildPaginationMeta } from '@application/helpers/pagination.helper';
import {
  buildUserListCacheKey,
  getUserCache,
  invalidateUserCache,
  setUserCache,
} from '@application/helpers/user-cache.helper';
import {
  assertBranchAccessible,
  resolveAccessibleBranchIds,
  type BranchAccessScope,
} from '@application/helpers/branch-access.helper';
import { assertUserInBranchScope } from '@application/helpers/user-access.helper';
import type { ImportResultDTO } from '@application/dtos/data-import.dto';
import {
  assertImportHeaders,
  assertWithinImportLimits,
  buildImportTemplateBuffer,
  createEmptyImportResult,
  parseImportFile,
} from '@application/helpers/data-import.helper';
import { getErrorMessage } from '@interfaces/common.interface';

export const USER_IMPORT_COLUMNS = [
  { key: 'name', sample: 'Jane Doe' },
  { key: 'email', sample: 'jane@example.com' },
  { key: 'mobile', sample: '9876543210' },
  { key: 'mobile_no2', sample: '' },
  { key: 'remarks', sample: '' },
  { key: 'password', sample: 'ChangeMe123!' },
  { key: 'role_name', sample: 'Manager' },
  { key: 'branch_code', sample: 'PUN01' },
  { key: 'status', sample: 'active' },
];

export type UserExportOptions = {
  search?: string;
  status?: string;
  roleId?: number;
  branchId?: number;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
};

export interface UserExportResult {
  buffer: Buffer;
  filename: string;
  rowCount: number;
}

type UserCreatePayload = Omit<Prisma.UserMasterCreateInput, 'role' | 'primaryBranch' | 'primaryShift'> & {
  branch_ids?: number[];
  role_id?: number;
  shift_id?: number | null;
  mobile_no2?: string | null;
  remarks?: string | null;
  photo_id?: number | null;
};

type UserUpdatePayload = Partial<Omit<Prisma.UserMasterUpdateInput, 'role' | 'primaryBranch' | 'primaryShift'>> & {
  branch_ids?: number[];
  role_id?: number;
  shift_id?: number | null;
  mobile_no2?: string | null;
  remarks?: string | null;
  photo_id?: number | null;
};

interface UserQueryOptions {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
  includeApproval?: boolean;
  skipCache?: boolean;
}

interface PaginatedResult<T> {
  data: T[];
  pagination: ApiPaginationMeta;
}

type PendingApprovalRequest = NonNullable<
  Awaited<ReturnType<typeof approvalRequestRepository.findPendingByEntityIds>>[number]
>;

type ApprovalWorkflowRequest = PendingApprovalRequest;

export interface UserListResult {
  data: UserMasterWithRelations[];
  pagination: PaginatedResult<UserMasterWithRelations>['pagination'];
  approvalByUserId: Map<number, ApprovalWorkflowRequest>;
  pendingCreates: PendingApprovalRequest[];
  approvalLookups: UserApprovalLookupMaps;
}

export type UserMutationResult = ApprovalMutationResult<UserMasterWithRelations>;

/**
 * User Service
 * Business logic for user CRUD, approval workflow, import/export, and branch access
 */
class UserService {
  private async refreshUserCache(): Promise<void> {
    try {
      await invalidateUserCache();
    } catch (error) {
      logger.warn({ error }, 'Failed to invalidate user cache');
    }
  }

  private extractBranchIds(data: unknown): number[] | undefined {
    const raw = (data as { branch_ids?: unknown })?.branch_ids;
    if (raw === undefined || raw === null) {
      return undefined;
    }
    const ids = (Array.isArray(raw) ? raw : [raw])
      .map((value) => Number(value))
      .filter((value) => Number.isInteger(value) && value > 0);
    return Array.from(new Set(ids));
  }

  private toAccessibleIds(scope: BranchAccessScope): number[] | undefined {
    return scope === 'ALL' ? undefined : scope;
  }

  private async resolveActorScope(actor: { userId: number; role?: string }) {
    const scope = await resolveAccessibleBranchIds(actor.userId, actor.role);
    return { scope, accessibleIds: this.toAccessibleIds(scope) };
  }

  private scopedCacheKey(
    baseKey: string,
    actor: { userId: number },
    scope: BranchAccessScope
  ): string {
    return `${baseKey}:user:${actor.userId}:scope:${scope === 'ALL' ? 'all' : 'scoped'}`;
  }

  private async assertPhotoExists(photoId: number | null | undefined): Promise<void> {
    if (photoId === undefined || photoId === null) {
      return;
    }
    const file = await fileMetadataRepository.findById(photoId);
    if (!file) {
      throw new Error(`File with id ${photoId} not found`);
    }
  }

  private async assertShiftExists(shiftId: number | null | undefined): Promise<void> {
    if (shiftId === undefined || shiftId === null) {
      return;
    }
    const shift = await shiftMasterRepository.findById(shiftId);
    if (!shift) {
      throw new Error(`Shift with id ${shiftId} not found`);
    }
  }

  private collectAssignedBranchIds(data: unknown): number[] {
    const source = (data ?? {}) as { branch_ids?: unknown };
    const rawIds = [
      ...(Array.isArray(source.branch_ids) ? source.branch_ids : [source.branch_ids]),
    ];
    return Array.from(
      new Set(
        rawIds
          .map((value) => Number(value))
          .filter((value) => Number.isInteger(value) && value > 0)
      )
    );
  }

  private assertAssignedBranchesInScope(branchIds: number[], scope: BranchAccessScope): void {
    for (const branchId of branchIds) {
      assertBranchAccessible(branchId, scope);
    }
  }

  private normalizeStatus(status: unknown): PrismaUserStatus | undefined {
    if (typeof status !== 'string') {
      return undefined;
    }
    const normalized = status.trim().toUpperCase();
    return normalized in PrismaUserStatus ? (normalized as PrismaUserStatus) : undefined;
  }

  private buildCreatePayload(data: UserCreatePayload): Record<string, unknown> {
    const {
      role_id,
      shift_id,
      branch_ids: _branchIds,
      mobile_no2,
      remarks,
      photo_id,
      ...rest
    } = data;
    return {
      ...rest,
      email: data.email.toLowerCase(),
      mobileNo2: mobile_no2,
      remarks,
      photoId: photo_id,
      role_id,
      shift_id,
      branch_ids: this.extractBranchIds(data),
    };
  }

  private buildUpdatePayload(data: UserUpdatePayload): Record<string, unknown> {
    const {
      role_id,
      shift_id,
      branch_ids: _branchIds,
      mobile_no2,
      remarks,
      photo_id,
      status,
      ...rest
    } = data;
    const resolvedStatus = this.normalizeStatus(status);
    return {
      ...rest,
      email: data.email ? (data.email as string).toLowerCase() : undefined,
      mobileNo2: mobile_no2,
      remarks,
      photoId: photo_id,
      role_id,
      shift_id,
      branch_ids: this.extractBranchIds(data),
      status: resolvedStatus,
    };
  }

  private userToSnapshot(user: UserMasterWithRelations): Record<string, unknown> {
    return {
      name: user.name,
      email: user.email,
      mobile: user.mobile,
      mobileNo2: user.mobileNo2,
      remarks: user.remarks,
      photoId: user.photoId,
      role_id: user.roleId,
      shift_id: user.shiftId,
      branch_ids: user.branches?.map((entry) => entry.branchId) ?? [],
      status: user.status,
    };
  }

  private async loadUser(entityId: number): Promise<UserMasterWithRelations> {
    const user = await userRepository.findByIdUnscoped(entityId);
    if (!user) {
      throw new Error(`User ${entityId} not found after approval`);
    }
    return user;
  }

  /**
   * Method to create a new user via the approval workflow.
   *
   * @param data
   * @param actor
   *
   * @returns applied or pending mutation result with the user record
   */
  async create(data: UserCreatePayload, actor: ApprovalActor): Promise<UserMutationResult> {
    try {
      const { scope } = await this.resolveActorScope(actor);
      await this.assertPhotoExists(data.photo_id);
      await this.assertShiftExists(data.shift_id);
      this.assertAssignedBranchesInScope(this.collectAssignedBranchIds(data), scope);
      const proposedData = this.buildCreatePayload(data);
      const result = await approvalOrchestratorService.submit({
        entityType: ApprovalEntityType.USER,
        action: ApprovalAction.CREATE,
        menuRoute: MenuRoute.USERS,
        actor,
        proposedData,
      });

      const mutationResult = await mapSubmitResultToMutationResult(result, (entityId) =>
        this.loadUser(entityId)
      );

      if (mutationResult.kind === 'applied') {
        await this.refreshUserCache();
        logger.info(`User created: ${maskEmail(data.email)} by user ${actor.userId}`);
      } else {
        logger.info(
          `User create submitted for approval: ${maskEmail(data.email)} by user ${actor.userId}`
        );
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, 'Error creating user:');
      throw error;
    }
  }

  private async loadApprovalLookups(
    requests: PendingApprovalRequest[]
  ): Promise<UserApprovalLookupMaps> {
    const snapshots = requests.flatMap((request) => [
      request.changes?.proposedData,
      request.changes?.previousData,
    ]);
    const { roleIds, branchIds } = collectUserApprovalLookupIds(snapshots);
    const [roleNames, branchNames] = await Promise.all([
      roleRepository.findNamesByIds(roleIds),
      branchMasterRepository.findNamesByIds(branchIds),
    ]);

    return { roleNames, branchNames };
  }

  private async loadApprovalWorkflowData(entityIds: number[], accessibleIds?: number[]) {
    const { pendingByEntityId, pendingCreates } = await loadEntityListApprovalData(
      ApprovalEntityType.USER,
      MenuRoute.USERS,
      entityIds,
      true
    );
    const scopedPendingCreates =
      accessibleIds === undefined
        ? pendingCreates
        : pendingCreates.filter((request) =>
            this.collectAssignedBranchIds(request.changes?.proposedData).some((branchId) =>
              accessibleIds.includes(branchId)
            )
          );

    return {
      approvalByUserId: pendingByEntityId,
      pendingCreates: scopedPendingCreates,
      approvalLookups: await this.loadApprovalLookups([
        ...Array.from(pendingByEntityId.values()),
        ...scopedPendingCreates,
      ]),
    };
  }

  /**
   * Method to retrieve paginated users with optional filters and approval metadata.
   *
   * @param options
   * @param actor
   *
   * @returns paginated user list with approval lookups and pending creates
   */
  async findAll(options: UserQueryOptions = {}, actor: ApprovalActor): Promise<UserListResult> {
    try {
      const { scope, accessibleIds } = await this.resolveActorScope(actor);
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

      const listCacheKey = CacheKeys.userList(
        buildUserListCacheKey({
          page,
          limit,
          search,
          status,
          sortBy,
          sortOrder,
          userId: actor.userId,
          accessScope: scope === 'ALL' ? 'all' : 'scoped',
        })
      );

      if (!skipCache) {
        const cached = await getUserCache<{
          data: UserMasterWithRelations[];
          pagination: PaginatedResult<UserMasterWithRelations>['pagination'];
        }>(listCacheKey);

        if (cached) {
          let approvalByUserId = new Map<number, ApprovalWorkflowRequest>();
          let pendingCreates: PendingApprovalRequest[] = [];
          let approvalLookups: UserApprovalLookupMaps = {
            roleNames: new Map(),
            branchNames: new Map(),
          };

          if (includeApproval) {
            const entityIds = cached.data.map((user) => user.id);
            const workflowData = await this.loadApprovalWorkflowData(entityIds, accessibleIds);
            approvalByUserId = workflowData.approvalByUserId;
            pendingCreates = workflowData.pendingCreates;
            approvalLookups = workflowData.approvalLookups;
          }

          return {
            data: cached.data,
            approvalByUserId,
            pendingCreates,
            approvalLookups,
            pagination: cached.pagination,
          };
        }
      }

      const { data, total } = await userRepository.findWithPagination(page, limit, {
        search,
        status,
        roleId: undefined,
        branchId: undefined,
        sortBy,
        sortOrder,
        includePendingApproval: includeApproval,
        accessibleIds,
      });

      let approvalByUserId = new Map<number, ApprovalWorkflowRequest>();
      let pendingCreates: PendingApprovalRequest[] = [];
      let approvalLookups: UserApprovalLookupMaps = {
        roleNames: new Map(),
        branchNames: new Map(),
      };

      if (includeApproval) {
        const entityIds = data.map((user) => user.id);
        const workflowData = await this.loadApprovalWorkflowData(entityIds, accessibleIds);
        approvalByUserId = workflowData.approvalByUserId;
        pendingCreates = workflowData.pendingCreates;
        approvalLookups = workflowData.approvalLookups;
      }

      const pagination = buildPaginationMeta(page, limit, total);
      const result = {
        data,
        approvalByUserId,
        pendingCreates,
        approvalLookups,
        pagination,
      };

      await setUserCache(listCacheKey, {
        data: includeApproval
          ? data.filter((user) => user.recordApprovalStatus === RecordApprovalStatus.APPROVED)
          : data,
        pagination,
      });

      return result;
    } catch (error) {
      logger.error({ error }, 'Error fetching users:');
      throw error;
    }
  }

  /**
   * Method to retrieve a single user by ID within the actor's branch scope.
   *
   * @param id
   * @param actor
   * @param skipCache
   *
   * @returns user record or null if not found
   */
  async findById(
    id: number,
    actor: ApprovalActor,
    skipCache = false
  ): Promise<UserMasterWithRelations | null> {
    try {
      const { scope } = await this.resolveActorScope(actor);
      const cacheKey = this.scopedCacheKey(CacheKeys.userById(id), actor, scope);

      if (!skipCache) {
        const cached = await getUserCache<UserMasterWithRelations>(cacheKey);
        if (cached) {
          assertUserInBranchScope(cached, scope);
          return cached;
        }
      }

      const user = await userRepository.findById(id);
      if (user) {
        assertUserInBranchScope(user, scope);
        await setUserCache(cacheKey, user);
      }

      return user;
    } catch (error) {
      logger.error({ error }, `Error fetching user with id ${id}:`);
      throw error;
    }
  }

  /**
   * Method to update an existing user via the approval workflow.
   *
   * @param id
   * @param data
   * @param actor
   *
   * @returns applied or pending mutation result, or null if user not found
   */
  async update(
    id: number,
    data: UserUpdatePayload,
    actor: ApprovalActor
  ): Promise<UserMutationResult | null> {
    try {
      const user = await userRepository.findByIdForStatusUpdate(id);
      if (!user) {
        return null;
      }

      const { scope } = await this.resolveActorScope(actor);
      assertUserInBranchScope(user, scope);
      await this.assertPhotoExists(data.photo_id);
      await this.assertShiftExists(data.shift_id);
      this.assertAssignedBranchesInScope(this.collectAssignedBranchIds(data), scope);

      const previousData = this.userToSnapshot(user);
      const proposedData = this.buildUpdatePayload(data);

      const result = await approvalOrchestratorService.submit({
        entityType: ApprovalEntityType.USER,
        action: ApprovalAction.UPDATE,
        menuRoute: MenuRoute.USERS,
        actor,
        entityId: id,
        entityVersion: BigInt(user.updatedAt),
        previousData,
        proposedData,
      });

      const mutationResult = await mapSubmitResultToMutationResult(result, (entityId) =>
        userRepository.findByIdForStatusUpdate(entityId).then((updatedUser) => {
          if (!updatedUser) {
            throw new Error(`User ${entityId} not found after approval`);
          }
          return updatedUser;
        })
      );

      if (mutationResult.kind === 'applied') {
        await this.refreshUserCache();
        logger.info(
          `User updated: ${maskEmail(mutationResult.data.email ?? user.email)} by user ${actor.userId}`
        );
      } else {
        logger.info(
          `User update submitted for approval: ${maskEmail(user.email)} by user ${actor.userId}`
        );
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error updating user with id ${id}:`);
      throw error;
    }
  }

  /**
   * Method to soft-delete a user via the approval workflow.
   *
   * @param id
   * @param actor
   *
   * @returns applied or pending mutation result, or null if user not found
   */
  async delete(id: number, actor: ApprovalActor): Promise<UserMutationResult | null> {
    try {
      const user = await userRepository.findByIdUnscoped(id);
      if (!user) {
        return null;
      }
      const { scope } = await this.resolveActorScope(actor);
      assertUserInBranchScope(user, scope);
      if (user.deletedAt !== null) {
        throw new Error('User is already deleted');
      }

      const mutationResult = await submitEntityDeleteApproval(
        {
          entityType: ApprovalEntityType.USER,
          menuRoute: MenuRoute.USERS,
          actor,
          entityId: id,
          entityVersion: BigInt(user.updatedAt),
          previousData: this.userToSnapshot(user),
        },
        (entityId) => this.loadUser(entityId)
      );

      if (mutationResult.kind === 'applied') {
        await this.refreshUserCache();
        logger.info(`User deleted (soft): ${maskEmail(user.email)}`);
      } else {
        logger.info(
          `User delete submitted for approval: ${maskEmail(user.email)} by user ${actor.userId}`
        );
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error deleting user with id ${id}:`);
      throw error;
    }
  }

  /**
   * Method to retrieve all active users within the actor's branch scope.
   *
   * @param actor
   * @param skipCache
   *
   * @returns list of active user records
   */
  async findAllActive(actor: ApprovalActor, skipCache = false): Promise<UserMasterWithRelations[]> {
    try {
      const { scope, accessibleIds } = await this.resolveActorScope(actor);
      const cacheKey = this.scopedCacheKey(CacheKeys.userActive(), actor, scope);

      if (!skipCache) {
        const cached = await getUserCache<UserMasterWithRelations[]>(cacheKey);
        if (cached) {
          return cached;
        }
      }

      const { data: users } = await userRepository.findWithPagination(1, 10_000, {
        status: PrismaUserStatus.ACTIVE,
        accessibleIds,
      });
      await setUserCache(cacheKey, users);
      return users;
    } catch (error) {
      logger.error({ error }, 'Error fetching active users:');
      throw error;
    }
  }

  async listActive(
    actor: ApprovalActor,
    options: UserQueryOptions = {}
  ): Promise<{
    data: UserListResult['data'];
    pagination: UserListResult['pagination'];
  }> {
    try {
      const { accessibleIds } = await this.resolveActorScope(actor);
      const {
        page = 1,
        limit = 10,
        search,
        sortBy = 'name',
        sortOrder = 'ASC',
      } = options;

      const { data, total } = await userRepository.findWithPagination(page, limit, {
        search,
        sortBy,
        sortOrder,
        status: PrismaUserStatus.ACTIVE,
        accessibleIds,
        includePendingApproval: false,
      });

      return { data, pagination: buildPaginationMeta(page, limit, total) };
    } catch (error) {
      logger.error({ error }, 'Error listing active users:');
      throw error;
    }
  }

  /**
   * Method to export users to an Excel file with optional filters.
   *
   * @param options
   * @param actor
   *
   * @returns Excel buffer, filename, and row count
   */
  async exportToExcel(
    options: UserExportOptions = {},
    actor: ApprovalActor
  ): Promise<UserExportResult> {
    try {
      const { accessibleIds } = await this.resolveActorScope(actor);
      const filter: UserListFilter = {
        search: options.search,
        status: options.status,
        roleId: options.roleId,
        branchId: options.branchId,
        sortBy: options.sortBy,
        sortOrder: options.sortOrder,
        accessibleIds,
      };

      const users = await userRepository.findForExport(filter);

      const rows = users.map((user) => ({
        id: user.id,
        name: user.name,
        email: user.email,
        mobile: user.mobile ?? '',
        mobile_no2: user.mobileNo2 ?? '',
        remarks: user.remarks ?? '',
        photo_id: user.photoId ?? '',
        role_name: user.role?.name ?? '',
        shift_name: user.primaryShift?.name ?? '',
        primary_branch_name: user.primaryBranch?.branchName ?? '',
        branch_count: user.branches?.length ?? 0,
        status: user.status === PrismaUserStatus.ACTIVE ? 'Active' : 'Inactive',
        last_login: formatDate(user.lastLogin),
        created_at: formatDate(user.createdAt),
        updated_at: formatDate(user.updatedAt),
      }));

      const payload: ExcelExportPayload = {
        sheetName: 'Users',
        columns: USER_EXPORT_COLUMNS,
        rows,
      };

      const buffer = await generateExcelBuffer(payload, 'user-excel-export.worker.js');

      logger.info(`User export generated: ${rows.length} rows`);

      return {
        buffer,
        filename: buildExportFilename('users-export'),
        rowCount: rows.length,
      };
    } catch (error) {
      logger.error({ error }, 'Error exporting users to Excel:');
      throw error;
    }
  }

  /**
   * Method to check whether an email is already registered.
   *
   * @param email
   * @param excludeId
   *
   * @returns true if the email exists, otherwise false
   */
  async isEmailExists(email: string, excludeId?: number): Promise<boolean> {
    try {
      return userRepository.emailExists(email, excludeId);
    } catch (error) {
      logger.error({ error }, `Error checking email ${email}:`);
      throw error;
    }
  }

  /**
   * Method to check whether a mobile number is already registered.
   *
   * @param mobile
   * @param excludeId
   *
   * @returns true if the mobile exists, otherwise false
   */
  async isMobileExists(mobile: string, excludeId?: number): Promise<boolean> {
    try {
      return userRepository.mobileExists(mobile, excludeId);
    } catch (error) {
      logger.error({ error }, `Error checking mobile ${mobile}:`);
      throw error;
    }
  }

  /**
   * Method to build a CSV or Excel import template for users.
   *
   * @param format
   *
   * @returns template buffer with content type and filename
   */
  async getImportTemplate(format: 'csv' | 'xlsx' = 'csv') {
    return buildImportTemplateBuffer(USER_IMPORT_COLUMNS, format, 'users');
  }

  /**
   * Method to import users from a CSV or Excel file.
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
    assertImportHeaders(rows, USER_IMPORT_COLUMNS.map(({ key }) => key));
    const result = createEmptyImportResult(rows.length);
    const seen = new Set<string>();

    for (let index = 0; index < rows.length; index++) {
      try {
        const row = rows[index];
        const name = String(row.name || '').trim();
        const email = String(row.email || '').trim().toLowerCase();
        const password = String(row.password || '');
        const roleName = String(row.role_name || '').trim();
        const branchCode = String(row.branch_code || '').trim().toUpperCase();
        if (!name) throw new Error('name is required');
        if (!email) throw new Error('email is required');
        if (seen.has(email)) throw new Error(`Duplicate email in file: ${email}`);
        seen.add(email);
        const existing = await userRepository.findByEmailForImport(email);
        if (!existing && !password) throw new Error('password is required when creating a user');

        let role_id: number | undefined;
        if (roleName) {
          const role = await roleRepository.findByName(roleName);
          if (!role) throw new Error(`Role not found: ${roleName}`);
          role_id = role.id;
        }
        let branch_ids: number[] | undefined;
        if (branchCode) {
          const branch = await branchMasterRepository.findByCode(branchCode);
          if (!branch) throw new Error(`Branch not found: ${branchCode}`);
          branch_ids = [branch.id];
        }
        const status = String(row.status || 'active').trim().toUpperCase() === 'INACTIVE'
          ? PrismaUserStatus.INACTIVE
          : PrismaUserStatus.ACTIVE;
        const payload: UserUpdatePayload = {
          name,
          email,
          mobile: String(row.mobile || '').trim() || null,
          mobile_no2: String(row.mobile_no2 || '').trim() || null,
          remarks: String(row.remarks || '').trim() || null,
          ...(password ? { password } : {}),
          ...(role_id !== undefined ? { role_id } : {}),
          ...(branch_ids !== undefined ? { branch_ids } : {}),
          status,
        };
        const mutation = existing
          ? await this.update(existing.id, payload, actor)
          : await this.create(payload as UserCreatePayload, actor);
        if (!mutation) throw new Error(`User not found for update: ${email}`);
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
   * Method to update a user's active/inactive status via the approval workflow.
   *
   * @param id
   * @param status
   * @param actor
   *
   * @returns applied or pending mutation result, or null if user not found
   */
  async updateStatus(
    id: number,
    status: EntityActiveStatus,
    actor: ApprovalActor
  ): Promise<UserMutationResult | null> {
    try {
      const user = await userRepository.findByIdForStatusUpdate(id);
      if (!user) {
        return null;
      }
      const { scope } = await this.resolveActorScope(actor);
      assertUserInBranchScope(user, scope);

      const nextStatus = toUserStatus(status);
      if (user.status === nextStatus) {
        return { kind: 'applied', data: user };
      }

      const previousData = this.userToSnapshot(user);
      const proposedData = { status: nextStatus };

      const result = await approvalOrchestratorService.submit({
        entityType: ApprovalEntityType.USER,
        action: ApprovalAction.UPDATE,
        menuRoute: MenuRoute.USERS,
        actor,
        entityId: id,
        entityVersion: BigInt(user.updatedAt),
        previousData,
        proposedData,
      });

      const mutationResult = await mapSubmitResultToMutationResult(result, (entityId) =>
        userRepository.findByIdForStatusUpdate(entityId).then((updatedUser) => {
          if (!updatedUser) {
            throw new Error(`User ${entityId} not found after approval`);
          }
          return updatedUser;
        })
      );

      if (mutationResult.kind === 'applied') {
        await this.refreshUserCache();
        logger.info(`User status updated: ${user.email} -> ${status} by user ${actor.userId}`);
      } else {
        logger.info(
          `User status update submitted for approval: ${user.email} by user ${actor.userId}`
        );
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error updating user status with id ${id}:`);
      throw error;
    }
  }

  /**
   * Method to approve a pending user approval request.
   *
   * @param requestId
   * @param actor
   * @param comment
   *
   * @returns the approved approval request record
   */
  async approveApprovalRequest(requestId: number, actor: ApprovalActor, comment?: string) {
    const requestToApprove = await this.assertUserApprovalRequest(requestId);
    await this.assertApprovalRequestInScope(requestToApprove, actor);
    const request = await approvalOrchestratorService.approve(requestId, actor, comment);
    await this.refreshUserCache();
    return request;
  }

  /**
   * Method to reject a pending user approval request.
   *
   * @param requestId
   * @param actor
   * @param reason
   *
   * @returns the rejected approval request record
   */
  async rejectApprovalRequest(requestId: number, actor: ApprovalActor, reason?: string) {
    const requestToReject = await this.assertUserApprovalRequest(requestId);
    await this.assertApprovalRequestInScope(requestToReject, actor);
    const request = await approvalOrchestratorService.reject(requestId, actor, reason);
    await this.refreshUserCache();
    return request;
  }

  private async assertApprovalRequestInScope(
    request: Awaited<ReturnType<typeof approvalRequestRepository.findById>>,
    actor: ApprovalActor
  ): Promise<void> {
    if (!request) {
      return;
    }
    const { scope } = await this.resolveActorScope(actor);
    const action = String(request.action).toUpperCase();

    if (action === String(ApprovalAction.CREATE)) {
      this.assertAssignedBranchesInScope(
        this.collectAssignedBranchIds(request.changes?.proposedData),
        scope
      );
      return;
    }

    if (action === String(ApprovalAction.UPDATE) || action === String(ApprovalAction.DELETE)) {
      const entityId = request.entityId;
      const user = entityId == null ? null : await userRepository.findByIdUnscoped(entityId);
      if (!user) {
        throw new Error(`User with id ${entityId ?? '?'} not found`);
      }
      assertUserInBranchScope(user, scope);
    }
  }

  private async assertUserApprovalRequest(requestId: number) {
    const request = await approvalRequestRepository.findById(requestId);
    if (!request) {
      throw new ApprovalError('Approval request not found', 404);
    }
    if (String(request.entityType) !== String(ApprovalEntityType.USER)) {
      throw new ApprovalError('This approval request is not for a user', 400);
    }
    return request;
  }
}

export default new UserService();
