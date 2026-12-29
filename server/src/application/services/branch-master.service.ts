'use strict';

import { formatDate } from '@application/helpers/date.helper';

import { logger } from '@config/logger';
import { BranchMaster } from '@prisma/client';
import branchMasterRepository from '@repositories/branch-master.repository';
import branchVendorAssignmentRepository, {
  type BranchVendorAssignmentListFilter,
  type BranchVendorMaterialPairInput,
  type BranchVendorSkuPairInput,
} from '@repositories/branch-vendor-assignment.repository';
import {
  ApprovalAction,
  ApprovalEntityType,
  MenuRoute,
  RecordApprovalStatus,
} from '@application/constants';
import { CacheKeys } from '@constants/cache.constants';
import type { ApprovalActor, ApprovalMutationResult } from '@application/approval/approval.types';
import { ApprovalError } from '@application/approval/approval.errors';
import {
  approveEntityApprovalRequest,
  rejectEntityApprovalRequest,
  loadEntityListApprovalData,
  submitEntityCreateApproval,
  submitEntityUpdateApproval,
  submitEntityDeleteApproval,
} from '@application/helpers/approval.helper';
import approvalOrchestratorService from '@services/approval-orchestrator.service';
import approvalRequestRepository from '@repositories/approval-request.repository';
import cassandraService from '@helpers/cassandra.helper';
import { ConflictException, NotFoundException } from '@application/errors/exceptions';
import type { PendingApprovalRowSource } from '@application/dtos/approval.dto';
import type { EntityActiveStatus } from '@application/helpers/status.helper';
import { toBranchStatus } from '@application/helpers/status.helper';
import { BranchStatus } from '@application/databases/prisma/sqlite-enums';
import { buildExportFilename, generateExcelBuffer } from '@application/helpers/excel-export.helper';
import {
  BRANCH_EXPORT_COLUMNS,
  ExcelExportPayload,
} from '@application/helpers/excel-export.builder';
import type { BranchListFilter } from '@repositories/branch-master.repository';
import { ApiPaginationMeta, buildPaginationMeta } from '@application/helpers/pagination.helper';
import {
  buildBranchListCacheKey,
  getBranchCache,
  invalidateBranchCache,
  setBranchCache,
} from '@application/helpers/branch-cache.helper';
import { validateBranchLocationChain } from '@application/helpers/branch-location.helper';
import { validateBranchRelationIds } from '@application/helpers/branch-relation.helper';
import {
  assertBranchAccessible,
  resolveAccessibleBranchIds,
  type BranchAccessScope,
} from '@application/helpers/branch-access.helper';
import userRepository from '@repositories/user.repository';
import { UserRole } from '@constants/user.constants';
import stateMasterRepository from '@repositories/state-master.repository';
import districtMasterRepository from '@repositories/district-master.repository';
import cityMasterRepository from '@repositories/city-master.repository';
import type { ImportResultDTO } from '@application/dtos/data-import.dto';
import {
  assertImportHeaders,
  assertWithinImportLimits,
  buildImportTemplateBuffer,
  createEmptyImportResult,
  parseImportFile,
} from '@application/helpers/data-import.helper';
import { getErrorMessage } from '@interfaces/common.interface';
import menuCardMasterService from '@services/menu-card-master.service';

export const BRANCH_IMPORT_COLUMNS = [
  { key: 'branch_name', sample: 'Pune Branch' },
  { key: 'branch_code', sample: 'PUN01' },
  { key: 'address', sample: 'Pune' },
  { key: 'contact_no', sample: '9876543210' },
  { key: 'pin', sample: '411001' },
  { key: 'lat', sample: '18.5204' },
  { key: 'long', sample: '73.8567' },
  { key: 'ro_type_id', sample: '1' },
  { key: 'ro_ownership_type_id', sample: '1' },
  { key: 'menu_card_id', sample: '1' },
  { key: 'account_name', sample: 'Acme Cafe' },
  { key: 'account_number', sample: '1234567890' },
  { key: 'ifsc', sample: 'HDFC0001234' },
  { key: 'upi_id', sample: 'acme@hdfc' },
  { key: 'state_code', sample: 'MH' },
  { key: 'district_name', sample: 'Pune' },
  { key: 'city_name', sample: 'Pune' },
  { key: 'parent_branch_code', sample: '' },
  { key: 'status', sample: 'active' },
];

/**
 * Convert a value to a finite number, or null when empty/invalid.
 *
 * @param value
 */
function toNumberOrNull(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/**
 * Convert a value to a trimmed string, or null when empty.
 *
 * @param value
 */
function toTrimmedStringOrNull(value: unknown): string | null {
  const trimmed = String(value ?? '').trim();
  return trimmed || null;
}

export type BranchExportOptions = {
  search?: string;
  status?: 'active' | 'inactive';
  parentId?: number;
  stateId?: number;
  districtId?: number;
  cityId?: number;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
};

export interface BranchExportResult {
  buffer: Buffer;
  filename: string;
  rowCount: number;
}

interface BranchQueryOptions {
  page?: number;
  limit?: number;
  search?: string;
  status?: 'active' | 'inactive';
  parentId?: number | null;
  stateId?: number;
  districtId?: number;
  cityId?: number;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
  includeApproval?: boolean;
  skipCache?: boolean;
}

type BranchReadActor = Pick<ApprovalActor, 'userId' | 'role'>;

interface BranchTreeNode {
  id: number;
  branch_name: string;
  branch_code: string;
  address: string | null;
  contact_no: string | null;
  state_id: number | null;
  district_id: number | null;
  city_id: number | null;
  parent_id: number | null;
  pin: string | null;
  lat: number | null;
  long: number | null;
  ro_type_id: number | null;
  ro_ownership_type_id: number | null;
  menu_card_id: number | null;
  account_name: string | null;
  account_number: string | null;
  ifsc: string | null;
  upi_id: string | null;
  status: string;
  created_at: number;
  updated_at: number;
  children?: BranchTreeNode[];
}

interface PaginatedResult<T> {
  data: T[];
  pagination: ApiPaginationMeta;
}

type BranchCreatePayload = {
  branch_code: string;
  branch_name: string;
  address?: string | null;
  contact_no?: string | null;
  state_id: number;
  district_id: number;
  city_id: number;
  parent_id?: number | null;
  pin?: string | null;
  lat?: number | null;
  long?: number | null;
  ro_type_id?: number | null;
  ro_ownership_type_id?: number | null;
  menu_card_id?: number | null;
  account_name?: string | null;
  account_number?: string | null;
  ifsc?: string | null;
  upi_id?: string | null;
  status?: 'active' | 'inactive';
};

type BranchUpdatePayload = Partial<BranchCreatePayload>;

export interface BranchListResult {
  data: BranchMaster[];
  pagination: PaginatedResult<BranchMaster>['pagination'];
  pendingByEntityId: Map<number, PendingApprovalRowSource>;
  pendingCreates: PendingApprovalRowSource[];
}

export type BranchMutationResult = ApprovalMutationResult<BranchMaster>;

function toBranchTreeNode(branch: BranchMaster): BranchTreeNode {
  return {
    id: branch.id,
    branch_name: branch.branchName,
    branch_code: branch.branchCode,
    address: branch.address,
    contact_no: branch.contactNo,
    state_id: branch.stateId,
    district_id: branch.districtId,
    city_id: branch.cityId,
    parent_id: branch.parentId,
    pin: branch.pin ?? null,
    lat: toNumberOrNull(branch.lat),
    long: toNumberOrNull(branch.long),
    ro_type_id: branch.roTypeId ?? null,
    ro_ownership_type_id: branch.roOwnershipTypeId ?? null,
    menu_card_id: branch.menuCardId ?? null,
    account_name: branch.accountName ?? null,
    account_number: branch.accountNumber ?? null,
    ifsc: branch.ifsc ?? null,
    upi_id: branch.upiId ?? null,
    status: branch.status.toLowerCase(),
    created_at: branch.createdAt,
    updated_at: branch.updatedAt,
  };
}

function buildBranchTree(
  branches: BranchMaster[],
  parentId: number | null = null,
  branchIds = new Set(branches.map((branch) => branch.id))
): BranchTreeNode[] {
  return branches
    .filter((branch) =>
      parentId === null
        ? branch.parentId === null || !branchIds.has(branch.parentId)
        : branch.parentId === parentId
    )
    .map((branch) => ({
      ...toBranchTreeNode(branch),
      children: buildBranchTree(branches, branch.id, branchIds),
    }));
}

/**
 * Branch Service
 * Business logic for branch CRUD, hierarchy, export, import, and approval workflows
 */
class BranchMasterService {
  private async refreshBranchCache(): Promise<void> {
    try {
      await invalidateBranchCache();
    } catch (error) {
      logger.warn({ error }, 'Failed to invalidate branch cache');
    }
  }

  private async validateParent(
    parentId: number | null | undefined,
    branchId?: number
  ): Promise<void> {
    if (parentId === undefined || parentId === null) {
      return;
    }

    if (branchId !== undefined && parentId === branchId) {
      throw new Error('Branch cannot be its own parent');
    }

    const parent = await branchMasterRepository.findById(parentId);
    if (!parent) {
      throw new Error(`Parent branch with id ${parentId} not found`);
    }

    if (branchId !== undefined) {
      const descendants = await this.getAllDescendantIds(branchId);
      if (descendants.includes(parentId)) {
        throw new Error('Cannot set a descendant as parent (circular reference)');
      }
    }
  }

  private async getAllDescendantIds(branchId: number): Promise<number[]> {
    const descendants: number[] = [];
    const children = await branchMasterRepository.findChildren(branchId, false);

    for (const child of children) {
      descendants.push(child.id);
      descendants.push(...(await this.getAllDescendantIds(child.id)));
    }

    return descendants;
  }

  private buildCreatePayload(
    data: BranchCreatePayload,
    createdBy: number
  ): Record<string, unknown> {
    return {
      branchName: data.branch_name,
      branchCode: data.branch_code.toUpperCase(),
      address: data.address ?? null,
      contactNo: data.contact_no ?? null,
      stateId: data.state_id,
      districtId: data.district_id,
      cityId: data.city_id,
      parentId: data.parent_id ?? null,
      pin: data.pin ?? null,
      lat: data.lat ?? null,
      long: data.long ?? null,
      roTypeId: data.ro_type_id ?? null,
      roOwnershipTypeId: data.ro_ownership_type_id ?? null,
      menuCardId: data.menu_card_id ?? null,
      accountName: data.account_name ?? null,
      accountNumber: data.account_number ?? null,
      ifsc: data.ifsc ?? null,
      upiId: data.upi_id ?? null,
      status: data.status ?? 'active',
      createdBy,
    };
  }

  private toAccessibleIds(scope: BranchAccessScope): number[] | undefined {
    return scope === 'ALL' ? undefined : scope;
  }

  private scopedCacheKey(
    baseKey: string,
    actor: BranchReadActor,
    scope: BranchAccessScope
  ): string {
    return `${baseKey}:user:${actor.userId}:scope:${scope === 'ALL' ? 'all' : 'scoped'}`;
  }

  private buildUpdatePayload(data: BranchUpdatePayload): Record<string, unknown> {
    return {
      branchName: data.branch_name,
      branchCode: data.branch_code ? data.branch_code.toUpperCase() : undefined,
      address: data.address,
      contactNo: data.contact_no,
      stateId: data.state_id,
      districtId: data.district_id,
      cityId: data.city_id,
      parentId: data.parent_id,
      pin: data.pin,
      lat: data.lat,
      long: data.long,
      roTypeId: data.ro_type_id,
      roOwnershipTypeId: data.ro_ownership_type_id,
      menuCardId: data.menu_card_id,
      accountName: data.account_name,
      accountNumber: data.account_number,
      ifsc: data.ifsc,
      upiId: data.upi_id,
      status: data.status,
    };
  }

  private branchToSnapshot(branch: BranchMaster): Record<string, unknown> {
    return {
      branchName: branch.branchName,
      branchCode: branch.branchCode,
      address: branch.address,
      contactNo: branch.contactNo,
      stateId: branch.stateId,
      districtId: branch.districtId,
      cityId: branch.cityId,
      parentId: branch.parentId,
      pin: branch.pin,
      lat: branch.lat,
      long: branch.long,
      roTypeId: branch.roTypeId,
      roOwnershipTypeId: branch.roOwnershipTypeId,
      menuCardId: branch.menuCardId,
      accountName: branch.accountName,
      accountNumber: branch.accountNumber,
      ifsc: branch.ifsc,
      upiId: branch.upiId,
      status: branch.status.toLowerCase(),
    };
  }

  private async loadBranch(entityId: number): Promise<BranchMaster> {
    const branch = await branchMasterRepository.findByIdUnscoped(entityId);
    if (!branch) {
      throw new Error(`Branch ${entityId} not found after approval`);
    }
    return branch;
  }

  /**
   * Method to create a new branch and submit it through the approval workflow.
   *
   * @param data
   * @param actor
   *
   * @returns applied branch record or pending approval result
   */
  async create(data: BranchCreatePayload, actor: ApprovalActor): Promise<BranchMutationResult> {
    try {
      await validateBranchLocationChain(data.state_id, data.district_id, data.city_id);
      await this.validateParent(data.parent_id ?? null);
      await validateBranchRelationIds({
        roTypeId: data.ro_type_id,
        roOwnershipTypeId: data.ro_ownership_type_id,
        menuCardId: data.menu_card_id,
      });

      const mutationResult = await submitEntityCreateApproval(
        {
          entityType: ApprovalEntityType.BRANCH,
          menuRoute: MenuRoute.BRANCHES,
          actor,
          proposedData: this.buildCreatePayload(data, actor.userId),
        },
        (entityId) => this.loadBranch(entityId)
      );

      if ((actor.role as UserRole) !== UserRole.SUPER_ADMIN) {
        const entityId =
          mutationResult.kind === 'applied' ? mutationResult.data.id : mutationResult.entityId;
        if (entityId !== undefined) {
          await userRepository.ensureUserBranch(actor.userId, entityId);
        }
      }

      if (mutationResult.kind === 'applied') {
        await this.refreshBranchCache();
        logger.info(
          `Branch created: ${mutationResult.data.branchName} (${mutationResult.data.branchCode})`
        );
      } else {
        logger.info(
          `Branch create submitted for approval: ${data.branch_code} by user ${actor.userId}`
        );
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, 'Error creating branch:');
      throw error;
    }
  }

  /**
   * Method to retrieve paginated branches with access scoping and pending approval data.
   *
   * @param options
   * @param actor
   *
   * @returns paginated branch list with approval metadata
   */
  async findAll(
    options: BranchQueryOptions = {},
    actor: BranchReadActor
  ): Promise<BranchListResult> {
    try {
      const scope = await resolveAccessibleBranchIds(actor.userId, actor.role);
      const accessibleIds = this.toAccessibleIds(scope);
      const {
        page = 1,
        limit = 10,
        search,
        status,
        parentId,
        stateId,
        districtId,
        cityId,
        sortBy = 'branch_name',
        sortOrder = 'ASC',
        includeApproval = true,
        skipCache = false,
      } = options;

      const listCacheKey = CacheKeys.branchList(
        buildBranchListCacheKey({
          page,
          limit,
          search,
          status,
          parentId,
          stateId,
          districtId,
          cityId,
          sortBy,
          sortOrder,
          userId: actor.userId,
          accessScope: scope === 'ALL' ? 'all' : 'scoped',
        })
      );

      if (!skipCache) {
        const cached = await getBranchCache<{
          data: BranchMaster[];
          pagination: PaginatedResult<BranchMaster>['pagination'];
        }>(listCacheKey);

        if (cached && !includeApproval) {
          const entityIds = cached.data.map((branch) => branch.id);
          const { pendingByEntityId, pendingCreates: loadedPendingCreates } =
            await loadEntityListApprovalData(
              ApprovalEntityType.BRANCH,
              MenuRoute.BRANCHES,
              entityIds,
              includeApproval
            );
          const pendingCreates =
            scope === 'ALL'
              ? loadedPendingCreates
              : loadedPendingCreates.filter((request) => request.makerId === actor.userId);

          return {
            data: cached.data,
            pendingByEntityId,
            pendingCreates,
            pagination: cached.pagination,
          };
        }
      }

      const { data, total } = await branchMasterRepository.findListWithPagination(page, limit, {
        search,
        status,
        parentId,
        stateId,
        districtId,
        cityId,
        sortBy,
        sortOrder,
        includePendingApproval: includeApproval,
        ...(accessibleIds === undefined ? {} : { accessibleIds }),
      });

      const entityIds = data.map((branch) => branch.id);
      const { pendingByEntityId, pendingCreates: loadedPendingCreates } =
        await loadEntityListApprovalData(
          ApprovalEntityType.BRANCH,
          MenuRoute.BRANCHES,
          entityIds,
          includeApproval
        );
      const pendingCreates =
        scope === 'ALL'
          ? loadedPendingCreates
          : loadedPendingCreates.filter((request) => request.makerId === actor.userId);

      const pagination = buildPaginationMeta(page, limit, total);
      const result = {
        data,
        pendingByEntityId,
        pendingCreates,
        pagination,
      };

      await setBranchCache(listCacheKey, {
        data: includeApproval
          ? data.filter((branch) => branch.recordApprovalStatus === RecordApprovalStatus.APPROVED)
          : data,
        pagination,
      });

      return result;
    } catch (error) {
      logger.error({ error }, 'Error fetching branches:');
      throw error;
    }
  }

  /**
   * Method to retrieve a branch by ID with hierarchy, respecting caller access scope.
   *
   * @param id
   * @param actor
   * @param skipCache
   *
   * @returns branch with hierarchy or null when not found
   */
  async findById(id: number, actor: BranchReadActor, skipCache = false) {
    try {
      const scope = await resolveAccessibleBranchIds(actor.userId, actor.role);
      assertBranchAccessible(id, scope);
      const cacheKey = this.scopedCacheKey(CacheKeys.branchById(id), actor, scope);

      if (!skipCache) {
        const cached =
          await getBranchCache<
            Awaited<ReturnType<typeof branchMasterRepository.findWithHierarchy>>
          >(cacheKey);
        if (cached) {
          return cached;
        }
      }

      const branch = await branchMasterRepository.findWithHierarchy(id);
      if (branch) {
        assertBranchAccessible(branch.id, scope);
        await setBranchCache(cacheKey, branch);
      }

      return branch;
    } catch (error) {
      logger.error({ error }, `Error fetching branch with id ${id}:`);
      throw error;
    }
  }

  /**
   * Method to retrieve the menu card assigned to a branch.
   *
   * @param branchId
   * @param actor
   *
   * @returns menu card record linked via branch.menu_card_id
   */
  async findMenuCardByBranchId(branchId: number, actor: BranchReadActor) {
    try {
      const branch = await this.findById(branchId, actor);
      if (!branch) {
        throw new Error(`Branch with id ${branchId} not found`);
      }
      if (!branch.menuCardId) {
        throw new Error(`No menu card assigned to branch with id ${branchId}`);
      }

      const menuCard = await menuCardMasterService.findById(branch.menuCardId);
      if (!menuCard) {
        throw new Error(`Menu card with id ${branch.menuCardId} not found`);
      }

      return menuCard;
    } catch (error) {
      logger.error({ error }, `Error fetching menu card for branch ${branchId}:`);
      throw error;
    }
  }

  /**
   * Method to retrieve the menu card for the logged-in user's first assigned branch.
   *
   * @param userId
   * @param actor
   *
   * @returns menu card record for branches[0] from the user login profile
   */
  async findMenuCardForLoggedInUser(userId: number, actor: BranchReadActor) {
    try {
      const user = await userRepository.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      const branchId = user.branches?.[0]?.branchId ?? user.branchId ?? null;
      if (!branchId) {
        throw new Error('No branch assigned to user');
      }

      return this.findMenuCardByBranchId(branchId, actor);
    } catch (error) {
      logger.error({ error }, `Error fetching menu card for user ${userId}:`);
      throw error;
    }
  }

  /**
   * Method to build the branch hierarchy tree for the caller's access scope.
   *
   * @param actor
   * @param activeOnly
   * @param skipCache
   *
   * @returns nested branch tree nodes
   */
  async findBranchTree(
    actor: BranchReadActor,
    activeOnly = true,
    skipCache = false
  ): Promise<BranchTreeNode[]> {
    try {
      const scope = await resolveAccessibleBranchIds(actor.userId, actor.role);
      const accessibleIds = this.toAccessibleIds(scope);
      const cacheKey = this.scopedCacheKey(CacheKeys.branchTree(activeOnly), actor, scope);

      if (!skipCache) {
        const cached = await getBranchCache<BranchTreeNode[]>(cacheKey);
        if (cached) {
          return cached;
        }
      }

      const branches = await branchMasterRepository.findAllForTree(activeOnly, accessibleIds);
      const tree = buildBranchTree(branches);

      await setBranchCache(cacheKey, tree);
      return tree;
    } catch (error) {
      logger.error({ error }, 'Error fetching branch tree:');
      throw error;
    }
  }

  /**
   * Method to retrieve direct child branches of a parent branch.
   *
   * @param parentId
   * @param actor
   * @param activeOnly
   * @param skipCache
   *
   * @returns list of child branch records
   */
  async findChildren(
    parentId: number,
    actor: BranchReadActor,
    activeOnly = true,
    skipCache = false
  ): Promise<BranchMaster[]> {
    try {
      const scope = await resolveAccessibleBranchIds(actor.userId, actor.role);
      const accessibleIds = this.toAccessibleIds(scope);
      const parent = await branchMasterRepository.findById(parentId);
      if (!parent) {
        throw new Error(`Branch with id ${parentId} not found`);
      }
      assertBranchAccessible(parent.id, scope);

      const cacheKey = this.scopedCacheKey(CacheKeys.branchChildren(parentId), actor, scope);

      if (!skipCache) {
        const cached = await getBranchCache<BranchMaster[]>(cacheKey);
        if (cached) {
          return cached;
        }
      }

      const children = await branchMasterRepository.findChildren(
        parentId,
        activeOnly,
        accessibleIds
      );
      await setBranchCache(cacheKey, children);
      return children;
    } catch (error) {
      logger.error({ error }, `Error fetching children for branch ${parentId}:`);
      throw error;
    }
  }

  /**
   * Method to retrieve all descendant branches of a parent branch.
   *
   * @param parentId
   * @param actor
   * @param activeOnly
   *
   * @returns list of descendant branch records
   */
  async findAllDescendants(
    parentId: number,
    actor: BranchReadActor,
    activeOnly = true
  ): Promise<BranchMaster[]> {
    try {
      const scope = await resolveAccessibleBranchIds(actor.userId, actor.role);
      const accessibleIds = this.toAccessibleIds(scope);
      const parent = await branchMasterRepository.findById(parentId);
      if (!parent) {
        throw new Error(`Branch with id ${parentId} not found`);
      }
      assertBranchAccessible(parent.id, scope);

      const allBranches = await branchMasterRepository.findAllForTree(activeOnly);
      const descendants: BranchMaster[] = [];

      const collectDescendants = (currentParentId: number) => {
        const children = allBranches.filter((branch) => branch.parentId === currentParentId);

        for (const child of children) {
          descendants.push(child);
          collectDescendants(child.id);
        }
      };

      collectDescendants(parentId);
      if (accessibleIds === undefined) {
        return descendants;
      }

      const accessibleIdSet = new Set(accessibleIds);
      return descendants.filter((branch) => accessibleIdSet.has(branch.id));
    } catch (error) {
      logger.error({ error }, `Error fetching descendants for branch ${parentId}:`);
      throw error;
    }
  }

  /**
   * Method to retrieve root branches with no parent for the caller's access scope.
   *
   * @param actor
   * @param activeOnly
   * @param skipCache
   *
   * @returns list of root branch records
   */
  async findRootBranches(
    actor: BranchReadActor,
    activeOnly = true,
    skipCache = false
  ): Promise<BranchMaster[]> {
    try {
      const scope = await resolveAccessibleBranchIds(actor.userId, actor.role);
      const accessibleIds = this.toAccessibleIds(scope);
      const cacheKey = this.scopedCacheKey(CacheKeys.branchRoot(), actor, scope);

      if (!skipCache) {
        const cached = await getBranchCache<BranchMaster[]>(cacheKey);
        if (cached) {
          return cached;
        }
      }

      const branches = await branchMasterRepository.findRootBranches(activeOnly, accessibleIds);
      await setBranchCache(cacheKey, branches);
      return branches;
    } catch (error) {
      logger.error({ error }, 'Error fetching root branches:');
      throw error;
    }
  }

  /**
   * Method to update an existing branch through the approval workflow.
   *
   * @param id
   * @param data
   * @param actor
   *
   * @returns applied or pending mutation result, or null when not found
   */
  async update(
    id: number,
    data: BranchUpdatePayload,
    actor: ApprovalActor
  ): Promise<BranchMutationResult | null> {
    try {
      const branch = await branchMasterRepository.findByIdIncludingInactive(id);
      if (!branch) {
        return null;
      }

      if (data.parent_id !== undefined) {
        await this.validateParent(data.parent_id, id);
      }

      const hasAnyLocation =
        data.state_id !== undefined || data.district_id !== undefined || data.city_id !== undefined;
      if (hasAnyLocation) {
        if (
          data.state_id === undefined ||
          data.district_id === undefined ||
          data.city_id === undefined
        ) {
          throw new Error('state_id, district_id, and city_id must all be provided together');
        }
        await validateBranchLocationChain(data.state_id, data.district_id, data.city_id);
      }

      await validateBranchRelationIds({
        roTypeId: data.ro_type_id,
        roOwnershipTypeId: data.ro_ownership_type_id,
        menuCardId: data.menu_card_id,
      });

      const mutationResult = await submitEntityUpdateApproval(
        {
          entityType: ApprovalEntityType.BRANCH,
          menuRoute: MenuRoute.BRANCHES,
          actor,
          entityId: id,
          entityVersion: BigInt(branch.updatedAt),
          previousData: this.branchToSnapshot(branch),
          proposedData: this.buildUpdatePayload(data),
        },
        (entityId) => this.loadBranch(entityId)
      );

      if (mutationResult.kind === 'applied') {
        await this.refreshBranchCache();
        logger.info(
          `Branch updated: ${mutationResult.data.branchName} (${mutationResult.data.branchCode})`
        );
      } else {
        logger.info(
          `Branch update submitted for approval: ${branch.branchCode} by user ${actor.userId}`
        );
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error updating branch with id ${id}:`);
      throw error;
    }
  }

  /**
   * Method to soft-delete a branch through the approval workflow.
   *
   * @param id
   * @param actor
   *
   * @returns applied or pending mutation result, or null when not found
   */
  async delete(id: number, actor: ApprovalActor): Promise<BranchMutationResult | null> {
    try {
      const branch = await branchMasterRepository.findByIdUnscoped(id);
      if (!branch) {
        return null;
      }
      if (branch.deletedAt !== null) {
        throw new Error('Branch is already deleted');
      }

      const hasChildren = await branchMasterRepository.hasChildren(id);
      if (hasChildren) {
        throw new Error(
          'Cannot delete branch with children. Reassign or delete child branches first.'
        );
      }

      const mutationResult = await submitEntityDeleteApproval(
        {
          entityType: ApprovalEntityType.BRANCH,
          menuRoute: MenuRoute.BRANCHES,
          actor,
          entityId: id,
          entityVersion: BigInt(branch.updatedAt),
          previousData: this.branchToSnapshot(branch),
        },
        (entityId) => this.loadBranch(entityId)
      );

      if (mutationResult.kind === 'applied') {
        await this.refreshBranchCache();
        logger.info(`Branch deleted (soft): ${branch.branchName} (${branch.branchCode})`);
      } else {
        logger.info(
          `Branch delete submitted for approval: ${branch.branchCode} by user ${actor.userId}`
        );
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error deleting branch with id ${id}:`);
      throw error;
    }
  }

  /**
   * Method to retrieve all active branches accessible to the caller.
   *
   * @param actor
   * @param skipCache
   *
   * @returns list of active branch records
   */
  async findAllActive(actor: BranchReadActor, skipCache = false): Promise<BranchMaster[]> {
    try {
      const scope = await resolveAccessibleBranchIds(actor.userId, actor.role);
      const accessibleIds = this.toAccessibleIds(scope);
      const cacheKey = this.scopedCacheKey(CacheKeys.branchActive(), actor, scope);

      if (!skipCache) {
        const cached = await getBranchCache<BranchMaster[]>(cacheKey);
        if (cached) {
          return cached;
        }
      }

      const branches = await branchMasterRepository.findActive(undefined, undefined, accessibleIds);
      await setBranchCache(cacheKey, branches);
      return branches;
    } catch (error) {
      logger.error({ error }, 'Error fetching active branches:');
      throw error;
    }
  }

  async listActive(
    actor: BranchReadActor,
    options: BranchQueryOptions = {}
  ): Promise<{
    data: BranchListResult['data'];
    pagination: BranchListResult['pagination'];
  }> {
    try {
      const scope = await resolveAccessibleBranchIds(actor.userId, actor.role);
      const accessibleIds = this.toAccessibleIds(scope);
      const {
        page = 1,
        limit = 10,
        search,
        parentId,
        stateId,
        districtId,
        cityId,
        sortBy = 'branch_name',
        sortOrder = 'ASC',
      } = options;

      const { data, total } = await branchMasterRepository.findListWithPagination(page, limit, {
        search,
        status: 'active',
        parentId,
        stateId,
        districtId,
        cityId,
        sortBy,
        sortOrder,
        includePendingApproval: false,
        ...(accessibleIds === undefined ? {} : { accessibleIds }),
      });

      return { data, pagination: buildPaginationMeta(page, limit, total) };
    } catch (error) {
      logger.error({ error }, 'Error listing active branches:');
      throw error;
    }
  }

  /**
   * Method to export filtered branches to an Excel buffer.
   *
   * @param options
   * @param actor
   *
   * @returns Excel buffer, filename, and row count
   */
  async exportToExcel(
    options: BranchExportOptions = {},
    actor: BranchReadActor
  ): Promise<BranchExportResult> {
    try {
      const scope = await resolveAccessibleBranchIds(actor.userId, actor.role);
      const accessibleIds = this.toAccessibleIds(scope);
      const filter: BranchListFilter = {
        search: options.search,
        status: options.status,
        parentId: options.parentId,
        stateId: options.stateId,
        districtId: options.districtId,
        cityId: options.cityId,
        sortBy: options.sortBy,
        sortOrder: options.sortOrder,
        ...(accessibleIds === undefined ? {} : { accessibleIds }),
      };

      const branches = await branchMasterRepository.findForExport(filter);

      const rows = branches.map((branch) => ({
        id: branch.id,
        branch_name: branch.branchName,
        branch_code: branch.branchCode,
        address: branch.address ?? '',
        contact_no: branch.contactNo ?? '',
        state_id: branch.stateId ?? '',
        district_id: branch.districtId ?? '',
        city_id: branch.cityId ?? '',
        pin: branch.pin ?? '',
        lat: toNumberOrNull(branch.lat) ?? '',
        long: toNumberOrNull(branch.long) ?? '',
        ro_type_id: branch.roTypeId ?? '',
        ro_ownership_type_id: branch.roOwnershipTypeId ?? '',
        menu_card_id: branch.menuCardId ?? '',
        account_name: branch.accountName ?? '',
        account_number: branch.accountNumber ?? '',
        ifsc: branch.ifsc ?? '',
        upi_id: branch.upiId ?? '',
        parent_id: branch.parentId ?? '',
        parent_name: branch.parent?.branchName ?? '',
        status: branch.status === BranchStatus.ACTIVE ? 'Active' : 'Inactive',
        user_count: branch.userBranches?.length ?? 0,
        created_at: formatDate(branch.createdAt),
        updated_at: formatDate(branch.updatedAt),
      }));

      const payload: ExcelExportPayload = {
        sheetName: 'Branches',
        columns: BRANCH_EXPORT_COLUMNS,
        rows,
      };

      const buffer = await generateExcelBuffer(payload, 'branch-excel-export.worker.js');

      logger.info(`Branch export generated: ${rows.length} rows`);

      return {
        buffer,
        filename: buildExportFilename('branches-export'),
        rowCount: rows.length,
      };
    } catch (error) {
      logger.error({ error }, 'Error exporting branches to Excel:');
      throw error;
    }
  }

  /**
   * Method to check whether a branch code already exists.
   *
   * @param branch_code
   * @param excludeId
   *
   * @returns true when the branch code is already in use
   */
  async isBranchCodeExists(branch_code: string, excludeId?: number): Promise<boolean> {
    try {
      return branchMasterRepository.codeExists(branch_code.toUpperCase(), excludeId);
    } catch (error) {
      logger.error({ error }, `Error checking branch code ${branch_code}:`);
      throw error;
    }
  }

  /**
   * Method to build a CSV or Excel import template for branches.
   *
   * @param format
   *
   * @returns template buffer with content type and filename
   */
  async getImportTemplate(format: 'csv' | 'xlsx' = 'csv') {
    return buildImportTemplateBuffer(BRANCH_IMPORT_COLUMNS, format, 'branches');
  }

  /**
   * Method to import branches from a CSV or Excel file.
   *
   * @param buffer
   * @param filename
   * @param actor
   *
   * @returns import summary with created, updated, pending, and failed counts
   */
  async importFromFile(
    buffer: Buffer,
    filename: string,
    actor: ApprovalActor
  ): Promise<ImportResultDTO> {
    assertWithinImportLimits(buffer.length, 0);
    const rows = await parseImportFile(buffer, filename);
    assertWithinImportLimits(buffer.length, rows.length);
    assertImportHeaders(rows, BRANCH_IMPORT_COLUMNS.map(({ key }) => key));
    const result = createEmptyImportResult(rows.length);
    const seen = new Set<string>();

    for (let index = 0; index < rows.length; index++) {
      try {
        const row = rows[index];
        const branchName = String(row.branch_name || '').trim();
        const branchCode = String(row.branch_code || '').trim().toUpperCase();
        const stateCode = String(row.state_code || '').trim().toUpperCase();
        const districtName = String(row.district_name || '').trim();
        const cityName = String(row.city_name || '').trim();
        const parentCode = String(row.parent_branch_code || '').trim().toUpperCase();
        const status = String(row.status || 'active').trim().toLowerCase() === 'inactive'
          ? 'inactive' as const
          : 'active' as const;
        if (!branchName) throw new Error('branch_name is required');
        if (!branchCode) throw new Error('branch_code is required');
        if (seen.has(branchCode)) throw new Error(`Duplicate branch_code in file: ${branchCode}`);
        seen.add(branchCode);

        const existing = await branchMasterRepository.findByCodeForImport(branchCode);
        if (!existing && (!stateCode || !districtName || !cityName)) {
          throw new Error('state_code, district_name, and city_name are required when creating a branch');
        }
        if ([stateCode, districtName, cityName].some(Boolean) && ![stateCode, districtName, cityName].every(Boolean)) {
          throw new Error('state_code, district_name, and city_name must all be provided together');
        }

        let location: { state_id?: number; district_id?: number; city_id?: number } = {};
        if (stateCode) {
          const state = await stateMasterRepository.findByStateCode(stateCode);
          if (!state) throw new Error(`State not found for state_code: ${stateCode}`);
          const district = await districtMasterRepository.findByNameAndStateId(districtName, state.id);
          if (!district) throw new Error(`District not found: ${districtName} in state ${stateCode}`);
          const city = await cityMasterRepository.findByNameAndDistrictId(cityName, district.id);
          if (!city) throw new Error(`City not found: ${cityName} in district ${districtName}`);
          location = { state_id: state.id, district_id: district.id, city_id: city.id };
        }
        let parent_id: number | null | undefined;
        if (parentCode) {
          const parent = await branchMasterRepository.findByCodeForImport(parentCode);
          if (!parent) throw new Error(`Parent branch not found: ${parentCode}`);
          parent_id = parent.id;
        } else if (!existing) {
          parent_id = null;
        }

        const payload = {
          branch_name: branchName,
          branch_code: branchCode,
          address: String(row.address || '').trim() || null,
          contact_no: String(row.contact_no || '').trim() || null,
          pin: toTrimmedStringOrNull(row.pin),
          lat: toNumberOrNull(row.lat),
          long: toNumberOrNull(row.long),
          ro_type_id: toNumberOrNull(row.ro_type_id),
          ro_ownership_type_id: toNumberOrNull(row.ro_ownership_type_id),
          menu_card_id: toNumberOrNull(row.menu_card_id),
          account_name: toTrimmedStringOrNull(row.account_name),
          account_number: toTrimmedStringOrNull(row.account_number),
          ifsc: toTrimmedStringOrNull(row.ifsc),
          upi_id: toTrimmedStringOrNull(row.upi_id),
          ...location,
          ...(parent_id !== undefined ? { parent_id } : {}),
          status,
        };
        const mutation = existing
          ? await this.update(existing.id, payload, actor)
          : await this.create(payload as BranchCreatePayload, actor);
        if (!mutation) throw new Error(`Branch not found for update: ${branchCode}`);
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
   * Method to update a branch's operational status through the approval workflow.
   *
   * @param id
   * @param status
   * @param actor
   *
   * @returns applied or pending mutation result, or null when not found
   */
  async updateStatus(
    id: number,
    status: EntityActiveStatus,
    actor: ApprovalActor
  ): Promise<BranchMutationResult | null> {
    try {
      const branch = await branchMasterRepository.findByIdIncludingInactive(id);
      if (!branch) {
        return null;
      }

      const nextStatus = toBranchStatus(status);
      if (branch.status === nextStatus) {
        return { kind: 'applied', data: branch };
      }

      if (nextStatus === BranchStatus.INACTIVE) {
        const hasChildren = await branchMasterRepository.hasChildren(id);
        if (hasChildren) {
          throw new Error(
            'Cannot deactivate branch with children. Reassign or deactivate child branches first.'
          );
        }
      }

      const mutationResult = await submitEntityUpdateApproval(
        {
          entityType: ApprovalEntityType.BRANCH,
          menuRoute: MenuRoute.BRANCHES,
          actor,
          entityId: id,
          entityVersion: BigInt(branch.updatedAt),
          previousData: this.branchToSnapshot(branch),
          proposedData: { status: nextStatus },
        },
        (entityId) => this.loadBranch(entityId)
      );

      if (mutationResult.kind === 'applied') {
        await this.refreshBranchCache();
        logger.info(
          `Branch status updated: ${branch.branchName} -> ${status} by user ${actor.userId}`
        );
      } else {
        logger.info(
          `Branch status update submitted for approval: ${branch.branchName} by user ${actor.userId}`
        );
      }

      return mutationResult;
    } catch (error) {
      logger.error({ error }, `Error updating branch status with id ${id}:`);
      throw error;
    }
  }

  /**
   * Method to approve a pending branch approval request.
   *
   * @param requestId
   * @param actor
   * @param comment
   *
   * @returns approved approval request record
   */
  async approveApprovalRequest(requestId: number, actor: ApprovalActor, comment?: string) {
    const request = await this.assertBranchMenuApprovalRequest(requestId);
    if (request.entityType === ApprovalEntityType.BRANCH_VENDOR_ASSIGNMENT) {
      return approvalOrchestratorService.approve(requestId, actor, comment);
    }

    const approved = await approveEntityApprovalRequest(
      requestId,
      ApprovalEntityType.BRANCH,
      'branch',
      actor,
      comment
    );

    await this.refreshBranchCache();

    return approved;
  }

  /**
   * Method to reject a pending branch approval request.
   *
   * @param requestId
   * @param actor
   * @param reason
   *
   * @returns rejected approval request record
   */
  async rejectApprovalRequest(requestId: number, actor: ApprovalActor, reason?: string) {
    const request = await this.assertBranchMenuApprovalRequest(requestId);
    if (request.entityType === ApprovalEntityType.BRANCH_VENDOR_ASSIGNMENT) {
      return approvalOrchestratorService.reject(requestId, actor, reason);
    }

    const rejected = await rejectEntityApprovalRequest(
      requestId,
      ApprovalEntityType.BRANCH,
      'branch',
      actor,
      reason
    );

    await this.refreshBranchCache();

    return rejected;
  }

  async assignVendor(
    data: {
      vendor_sku?: BranchVendorSkuPairInput[];
      vendor_material?: BranchVendorMaterialPairInput[];
    },
    actor: ApprovalActor
  ): Promise<
    ApprovalMutationResult<{
      vendor_sku: BranchVendorSkuPairInput[];
      vendor_material: BranchVendorMaterialPairInput[];
      links_created: number;
    }>
  > {
    const vendor_sku = data.vendor_sku ?? [];
    const vendor_material = data.vendor_material ?? [];

    this.assertNoDuplicateBranchVendorPairs(vendor_sku, vendor_material);
    await this.assertBranchVendorRefsExist(vendor_sku, vendor_material);
    await this.assertBranchVendorPairsAvailable(vendor_sku, vendor_material);

    const proposedData = { vendor_sku, vendor_material };
    const submitResult = await approvalOrchestratorService.submit({
      entityType: ApprovalEntityType.BRANCH_VENDOR_ASSIGNMENT,
      action: ApprovalAction.CREATE,
      menuRoute: MenuRoute.BRANCHES,
      actor,
      proposedData,
    });

    if (submitResult.autoApproved) {
      logger.info(
        `Branch vendor assignment applied: ${vendor_sku.length} vendor_sku, ${vendor_material.length} vendor_material by user ${actor.userId}`
      );
      return {
        kind: 'applied',
        data: {
          vendor_sku,
          vendor_material,
          links_created: vendor_sku.length + vendor_material.length,
        },
        approvalRequestId: submitResult.approvalRequestId,
        requestNo: submitResult.requestNo,
      };
    }

    logger.info(`Branch vendor assignment submitted for approval by user ${actor.userId}`);
    return {
      kind: 'pending',
      approvalRequestId: submitResult.approvalRequestId!,
      requestNo: submitResult.requestNo!,
      entityId: submitResult.entityId,
    };
  }

  async listVendorAssignments(options: {
    page?: number;
    limit?: number;
    branch_id?: number;
    vendor_sku_id?: number;
    vendor_material_id?: number;
  }): Promise<{
    vendor_sku: Awaited<
      ReturnType<typeof branchVendorAssignmentRepository.findAssignments>
    >['vendor_sku'];
    vendor_material: Awaited<
      ReturnType<typeof branchVendorAssignmentRepository.findAssignments>
    >['vendor_material'];
    pagination: ApiPaginationMeta;
  }> {
    const page = options.page ?? 1;
    const limit = options.limit ?? 10;
    const filter: BranchVendorAssignmentListFilter = {
      branch_id: options.branch_id,
      vendor_sku_id: options.vendor_sku_id,
      vendor_material_id: options.vendor_material_id,
    };

    const [total, result] = await Promise.all([
      branchVendorAssignmentRepository.countAssignments(filter),
      branchVendorAssignmentRepository.findAssignments(page, limit, filter),
    ]);

    return {
      vendor_sku: result.vendor_sku,
      vendor_material: result.vendor_material,
      pagination: buildPaginationMeta(page, limit, total),
    };
  }

  async updateVendorAssignments(
    data: {
      vendor_sku?: BranchVendorSkuPairInput[];
      vendor_material?: BranchVendorMaterialPairInput[];
    },
    actor: ApprovalActor
  ): Promise<
    ApprovalMutationResult<{
      vendor_sku: BranchVendorSkuPairInput[];
      vendor_material: BranchVendorMaterialPairInput[];
      links_created: number;
    }>
  > {
    const vendor_sku = data.vendor_sku ?? [];
    const vendor_material = data.vendor_material ?? [];

    this.assertNoDuplicateBranchVendorPairs(vendor_sku, vendor_material);
    await this.assertBranchVendorRefsExist(vendor_sku, vendor_material);

    const branchIds = [
      ...new Set([
        ...vendor_sku.map((pair) => pair.branch_id),
        ...vendor_material.map((pair) => pair.branch_id),
      ]),
    ];
    const previousData = await this.buildBranchVendorAssignmentSnapshot(branchIds);
    const proposedData = { vendor_sku, vendor_material };

    const submitResult = await approvalOrchestratorService.submit({
      entityType: ApprovalEntityType.BRANCH_VENDOR_ASSIGNMENT,
      action: ApprovalAction.UPDATE,
      menuRoute: MenuRoute.BRANCHES,
      actor,
      previousData,
      proposedData,
    });

    if (submitResult.autoApproved) {
      logger.info(
        `Branch vendor assignment updated: ${vendor_sku.length} vendor_sku, ${vendor_material.length} vendor_material by user ${actor.userId}`
      );
      return {
        kind: 'applied',
        data: {
          vendor_sku,
          vendor_material,
          links_created: vendor_sku.length + vendor_material.length,
        },
        approvalRequestId: submitResult.approvalRequestId,
        requestNo: submitResult.requestNo,
      };
    }

    logger.info(`Branch vendor assignment update submitted for approval by user ${actor.userId}`);
    return {
      kind: 'pending',
      approvalRequestId: submitResult.approvalRequestId!,
      requestNo: submitResult.requestNo!,
      entityId: submitResult.entityId,
    };
  }

  async deleteVendorAssignments(
    data: {
      vendor_sku?: BranchVendorSkuPairInput[];
      vendor_material?: BranchVendorMaterialPairInput[];
    },
    actor: ApprovalActor
  ): Promise<
    ApprovalMutationResult<{
      vendor_sku: BranchVendorSkuPairInput[];
      vendor_material: BranchVendorMaterialPairInput[];
      links_deleted: number;
    }>
  > {
    const vendor_sku = data.vendor_sku ?? [];
    const vendor_material = data.vendor_material ?? [];

    this.assertNoDuplicateBranchVendorPairs(vendor_sku, vendor_material);
    await this.assertBranchVendorRefsExist(vendor_sku, vendor_material);
    await this.assertBranchVendorPairsExistForDelete(vendor_sku, vendor_material);

    const proposedData = { vendor_sku, vendor_material };
    const submitResult = await approvalOrchestratorService.submit({
      entityType: ApprovalEntityType.BRANCH_VENDOR_ASSIGNMENT,
      action: ApprovalAction.DELETE,
      menuRoute: MenuRoute.BRANCHES,
      actor,
      proposedData,
    });

    if (submitResult.autoApproved) {
      logger.info(
        `Branch vendor assignment deleted: ${vendor_sku.length} vendor_sku, ${vendor_material.length} vendor_material by user ${actor.userId}`
      );
      return {
        kind: 'applied',
        data: {
          vendor_sku,
          vendor_material,
          links_deleted: vendor_sku.length + vendor_material.length,
        },
        approvalRequestId: submitResult.approvalRequestId,
        requestNo: submitResult.requestNo,
      };
    }

    logger.info(`Branch vendor assignment delete submitted for approval by user ${actor.userId}`);
    return {
      kind: 'pending',
      approvalRequestId: submitResult.approvalRequestId!,
      requestNo: submitResult.requestNo!,
      entityId: submitResult.entityId,
    };
  }

  async approveVendorAssignmentRequest(
    requestId: number,
    actor: ApprovalActor,
    comment?: string
  ) {
    await this.assertBranchVendorAssignmentApprovalRequest(requestId);
    return approvalOrchestratorService.approve(requestId, actor, comment);
  }

  async rejectVendorAssignmentRequest(
    requestId: number,
    actor: ApprovalActor,
    reason?: string
  ) {
    await this.assertBranchVendorAssignmentApprovalRequest(requestId);
    return approvalOrchestratorService.reject(requestId, actor, reason);
  }

  private async buildBranchVendorAssignmentSnapshot(branchIds: number[]) {
    const { vendor_sku, vendor_material } =
      await branchVendorAssignmentRepository.findAssignmentsByBranchIds(branchIds);
    return {
      vendor_sku: vendor_sku.map((row) => ({
        branch_id: row.branchId,
        vendor_sku_id: row.vendorSkuId,
      })),
      vendor_material: vendor_material.map((row) => ({
        branch_id: row.branchId,
        vendor_material_id: row.vendorMaterialId,
      })),
    };
  }

  private async assertBranchMenuApprovalRequest(requestId: number) {
    if (!cassandraService.isCassandraEnabled()) {
      throw new ApprovalError(
        'Approval workflow is disabled. The SQLite store is not ready.',
        503
      );
    }
    const request = await approvalRequestRepository.findById(requestId);
    if (!request) {
      throw new ApprovalError('Approval request not found', 404);
    }
    const allowed = new Set([
      ApprovalEntityType.BRANCH,
      ApprovalEntityType.BRANCH_VENDOR_ASSIGNMENT,
    ]);
    if (!allowed.has(request.entityType as ApprovalEntityType)) {
      throw new ApprovalError('This approval request is not for a branch', 400);
    }
    return request;
  }

  private async assertBranchVendorAssignmentApprovalRequest(requestId: number) {
    if (!cassandraService.isCassandraEnabled()) {
      throw new ApprovalError(
        'Approval workflow is disabled. The SQLite store is not ready.',
        503
      );
    }
    const request = await approvalRequestRepository.findById(requestId);
    if (!request) {
      throw new ApprovalError('Approval request not found', 404);
    }
    if (request.entityType !== ApprovalEntityType.BRANCH_VENDOR_ASSIGNMENT) {
      throw new ApprovalError(
        'This approval request is not for a branch vendor assignment',
        400
      );
    }
    return request;
  }

  private assertNoDuplicateBranchVendorPairs(
    vendor_sku: BranchVendorSkuPairInput[],
    vendor_material: BranchVendorMaterialPairInput[]
  ): void {
    const skuKeys = new Set<string>();
    for (const pair of vendor_sku) {
      const key = `${pair.branch_id}:${pair.vendor_sku_id}`;
      if (skuKeys.has(key)) {
        throw new ConflictException(
          `Duplicate branch-vendor-SKU pair in request: branch_id ${pair.branch_id}, vendor_sku_id ${pair.vendor_sku_id}`
        );
      }
      skuKeys.add(key);
    }

    const materialKeys = new Set<string>();
    for (const pair of vendor_material) {
      const key = `${pair.branch_id}:${pair.vendor_material_id}`;
      if (materialKeys.has(key)) {
        throw new ConflictException(
          `Duplicate branch-vendor-material pair in request: branch_id ${pair.branch_id}, vendor_material_id ${pair.vendor_material_id}`
        );
      }
      materialKeys.add(key);
    }
  }

  private async assertBranchVendorRefsExist(
    vendor_sku: BranchVendorSkuPairInput[],
    vendor_material: BranchVendorMaterialPairInput[]
  ): Promise<void> {
    const branchIds = [
      ...new Set([
        ...vendor_sku.map((pair) => pair.branch_id),
        ...vendor_material.map((pair) => pair.branch_id),
      ]),
    ];
    const vendorSkuIds = [...new Set(vendor_sku.map((pair) => pair.vendor_sku_id))];
    const vendorMaterialIds = [
      ...new Set(vendor_material.map((pair) => pair.vendor_material_id)),
    ];

    const [existingBranches, existingVendorSkus, existingVendorMaterials] = await Promise.all([
      branchVendorAssignmentRepository.findExistingBranchIds(branchIds),
      branchVendorAssignmentRepository.findExistingVendorSkuIds(vendorSkuIds),
      branchVendorAssignmentRepository.findExistingVendorMaterialIds(vendorMaterialIds),
    ]);

    const branchSet = new Set(existingBranches);
    for (const id of branchIds) {
      if (!branchSet.has(id)) {
        throw new NotFoundException(`Branch with id ${id} not found`);
      }
    }

    const vendorSkuSet = new Set(existingVendorSkus);
    for (const id of vendorSkuIds) {
      if (!vendorSkuSet.has(id)) {
        throw new NotFoundException(`Vendor SKU with id ${id} not found`);
      }
    }

    const vendorMaterialSet = new Set(existingVendorMaterials);
    for (const id of vendorMaterialIds) {
      if (!vendorMaterialSet.has(id)) {
        throw new NotFoundException(`Vendor material with id ${id} not found`);
      }
    }
  }

  private async assertBranchVendorPairsAvailable(
    vendor_sku: BranchVendorSkuPairInput[],
    vendor_material: BranchVendorMaterialPairInput[]
  ): Promise<void> {
    const [existingSku, existingMaterial] = await Promise.all([
      branchVendorAssignmentRepository.findExistingSkuPairs(vendor_sku),
      branchVendorAssignmentRepository.findExistingMaterialPairs(vendor_material),
    ]);

    if (existingSku.length > 0) {
      const first = existingSku[0];
      throw new ConflictException(
        `Branch-vendor-SKU link already exists for branch_id ${first.branchId} and vendor_sku_id ${first.vendorSkuId}`
      );
    }

    if (existingMaterial.length > 0) {
      const first = existingMaterial[0];
      throw new ConflictException(
        `Branch-vendor-material link already exists for branch_id ${first.branchId} and vendor_material_id ${first.vendorMaterialId}`
      );
    }
  }

  private async assertBranchVendorPairsExistForDelete(
    vendor_sku: BranchVendorSkuPairInput[],
    vendor_material: BranchVendorMaterialPairInput[]
  ): Promise<void> {
    const [existingSku, existingMaterial] = await Promise.all([
      branchVendorAssignmentRepository.findExistingSkuPairs(vendor_sku),
      branchVendorAssignmentRepository.findExistingMaterialPairs(vendor_material),
    ]);

    if (existingSku.length === 0 && existingMaterial.length === 0) {
      throw new NotFoundException('No matching branch vendor assignment links found to delete');
    }
  }
}

export default new BranchMasterService();
