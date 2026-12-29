
/**
 * State Repository
 * Data access layer for state operations.
 */

import { BaseRepository } from './base.repository';
import prisma from '../databases/prisma/prisma.client';
import { StateMaster, Prisma } from '@prisma/client';
import { StateStatus } from '@application/databases/prisma/sqlite-enums';
import { logger } from '@config/logger';
import { RecordApprovalStatus } from '@application/constants';
import {
  withApprovedOnly,
  withApprovedOrPending,
} from '@application/helpers/record-approval.helper';
import { withNotDeleted } from './soft-delete.helper';
import { buildSearchOrFromJson } from '@helpers/search-config.helper';

const SEARCH_CONFIG_KEY = 'search/state-master-search.json';
const FALLBACK_SEARCH_FIELDS = ['stateName', 'stateCode', 'gstStateCode'] as const;
const SEARCH_FIELD_ALLOWLIST = new Set([
  'stateName',
  'stateCode',
  'gstStateCode',
]);

export type StateListFilter = {
  search?: string;
  status?: StateStatus | string;

  sortBy?: string;
  sortOrder?: string;
  includePendingApproval?: boolean;
};

/** Maps API sort fields to Prisma order-by columns */
const SORT_FIELD_MAP: Record<string, keyof Prisma.StateMasterOrderByWithRelationInput> = {
  id: 'id',

  state_name: 'stateName',

  stateName: 'stateName',


  state_code: 'stateCode',

  stateCode: 'stateCode',


  gst_state_code: 'gstStateCode',

  gstStateCode: 'gstStateCode',


  createdAt: 'createdAt',
  created_at: 'createdAt',
  updatedAt: 'updatedAt',
  updated_at: 'updatedAt',
};

/** Resolve list sort options into a Prisma order-by clause */
function resolveOrderBy(
  sortBy?: string,
  sortOrder?: string,
): Prisma.StateMasterOrderByWithRelationInput {
  const order = (sortOrder?.toLowerCase() === 'desc' ? 'desc' : 'asc') as Prisma.SortOrder;
  const field = sortBy ? SORT_FIELD_MAP[sortBy] : undefined;
  return field ? { [field]: order } : { stateName: 'asc' };
}

/** Normalize API status values to Prisma status enum */
function normalizeStatus(status: string): StateStatus | undefined {
  const normalized = status.trim().toUpperCase();
  return normalized in StateStatus ? (normalized as StateStatus) : undefined;
}

/** Repository for state CRUD queries */
export class StateMasterRepository extends BaseRepository<StateMaster> {
  /** Initialize repository against the stateMaster Prisma model */
  constructor() {
    super('stateMaster');
  }

  private async buildListWhere(filter?: StateListFilter): Promise<Prisma.StateMasterWhereInput> {
    const where = filter?.includePendingApproval
      ? withApprovedOrPending<Prisma.StateMasterWhereInput>({})
      : withApprovedOnly<Prisma.StateMasterWhereInput>({});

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
          ? normalizeStatus(filter.status)
          : filter.status;
      if (normalized) {
        where.status = normalized;
      }
    }


    return where;
  }

  /**
   * Find active state by ID
   */
  async findById(id: number | string): Promise<StateMaster | null> {
    try {
      const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
      return await prisma.stateMaster.findFirst({
        where: withApprovedOnly({
          id: recordId,
          status: StateStatus.ACTIVE,
        }),
      });
    } catch (error) {
      logger.error({ error }, 'Error finding state by ID:');
      throw error;
    }
  }

  /**
   * Find state by ID including inactive status
   */
  async findByIdIncludingInactive(id: number | string): Promise<StateMaster | null> {
    const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
    if (!Number.isInteger(recordId) || recordId <= 0) {
      return null;
    }

    try {
      return await prisma.stateMaster.findFirst({
        where: withApprovedOnly({ id: recordId }),
      });
    } catch (error) {
      logger.error({ error }, 'Error finding state by ID including inactive:');
      throw error;
    }
  }

  /**
   * Find state by ID without soft-delete or approval filters
   */
  async findByIdUnscoped(id: number): Promise<StateMaster | null> {
    try {
      return await prisma.stateMaster.findUnique({ where: { id } });
    } catch (error) {
      logger.error({ error }, 'Error finding state by ID unscoped:');
      throw error;
    }
  }

  /**
   * Find records with pagination
   */
  async findWithPagination(page: number = 1, limit: number = 10, filter?: StateListFilter) {
    try {
      const skip = (page - 1) * limit;
      const where = await this.buildListWhere(filter);
      const orderBy = resolveOrderBy(filter?.sortBy, filter?.sortOrder);

      const [data, total] = await Promise.all([
        prisma.stateMaster.findMany({
          where,
          skip,
          take: limit,
          orderBy,
        }),
        prisma.stateMaster.count({ where }),
      ]);

      return { data, total, page, limit, pages: Math.ceil(total / limit) };
    } catch (error) {
      logger.error({ error }, 'Error finding state records with pagination:');
      throw error;
    }
  }

  /**
   * Find all records matching filters for Excel export (no pagination)
   */
  async findForExport(filter?: StateListFilter): Promise<StateMaster[]> {
    try {
      return await prisma.stateMaster.findMany({
        where: await this.buildListWhere(filter),
        orderBy: resolveOrderBy(filter?.sortBy, filter?.sortOrder),
        take: 10_000,
      });
    } catch (error) {
      logger.error({ error }, 'Error finding state records for export:');
      throw error;
    }
  }

  /**
   * Find active records
   */
  async findActive(
    page: number = 1,
    limit: number = 10,
    filter?: Omit<StateListFilter, 'status'>
  ) {
    return this.findWithPagination(page, limit, {
      ...filter,
      status: StateStatus.ACTIVE,
      includePendingApproval: false,
    });
  }

  /**
   * Create state
   */
  async create(data: Prisma.StateMasterCreateInput): Promise<StateMaster> {
    try {
      return await prisma.stateMaster.create({ data });
    } catch (error) {
      logger.error({ error }, 'Error creating state:');
      throw error;
    }
  }

  /**
   * Update state
   */
  async update(id: number, data: Prisma.StateMasterUpdateInput): Promise<StateMaster> {
    try {
      return await prisma.stateMaster.update({ where: { id }, data });
    } catch (error) {
      logger.error({ error }, 'Error updating state:');
      throw error;
    }
  }

  /**
   * Soft delete state by setting deleted_at
   */
  async softDeleteState(id: number): Promise<StateMaster> {
    return super.softDelete(id);
  }



  /**
   * Check if code exists
   */
  async codeExists(code: string, excludeId?: number): Promise<boolean> {
    try {
      const codeField = 'stateCode';
      const where = withNotDeleted<Prisma.StateMasterWhereInput>({
        [codeField]: code,
        recordApprovalStatus: { not: RecordApprovalStatus.REJECTED },
      } as Prisma.StateMasterWhereInput);

      if (excludeId) {
        where.id = { not: excludeId };
      }

      const record = await prisma.stateMaster.findFirst({ where });
      return record !== null;
    } catch (error) {
      logger.error({ error }, 'Error checking if state code exists:');
      throw error;
    }
  }

  /**
   * Find state by code including soft-deleted rows (for import upsert).
   */
  async findByStateCode(code: string): Promise<StateMaster | null> {
    try {
      return await prisma.stateMaster.findFirst({
        where: {
          stateCode: code,
          recordApprovalStatus: { not: RecordApprovalStatus.REJECTED },
        },
        orderBy: { deletedAt: 'asc' },
      });
    } catch (error) {
      logger.error({ error }, 'Error finding state by code:');
      throw error;
    }
  }

}

/**
 * Singleton repository instance used across the application.
 */
const stateMasterRepository = new StateMasterRepository();

export default stateMasterRepository;
