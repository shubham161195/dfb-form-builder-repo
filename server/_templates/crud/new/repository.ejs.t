---
to: src/application/repositories/<%= h.changeCase.kebab(name.replace(/-master$/, '')) %>.repository.ts
---
<%
const entity = name.replace(/-master$/, '');
const pascal = h.changeCase.pascal(name);
const pascalEntity = h.changeCase.pascal(entity);
const statusEnum = pascalEntity + 'Status';
const prismaDelegate = h.changeCase.camel(name);
const fieldList = (locals.fields || '').split(',').filter(Boolean);
const skipFields = ['created_by', 'updated_by', 'created_at', 'updated_at', 'status'];
const apiFields = fieldList.filter(f => !skipFields.includes(f.split(':')[0].trim()));
const defaultSort = apiFields.length > 0 ? h.changeCase.camel(apiFields[0].split(':')[0].trim()) : 'id';
const hasCodeField = apiFields.some(f => f.split(':')[0].trim().includes('code'));
const hasNameField = apiFields.some(f => f.split(':')[0].trim() === 'name');
const hasParentId = apiFields.some(f => f.split(':')[0].trim() === 'parent_id');
const defaultSortPrisma = h.changeCase.camel(defaultSort);
function isRelationId(fieldName, fieldType) {
  const fn = String(fieldName || '').trim();
  if (!fn.endsWith('_id') || ['parent_id', 'created_by', 'updated_by'].includes(fn)) return false;
  const raw = String(fieldType || '').trim().toLowerCase().replace(/\?$/, '');
  if (raw !== 'number' && raw !== 'numner') return false;
  const related = fn.slice(0, -3).replace(/_/g, '-');
  const self = String(name || '').replace(/-master$/, '');
  return related !== self;
}
const fkFields = apiFields
  .map(f => {
    const parts = f.split(':');
    return { fn: parts[0].trim(), fieldType: parts[1] };
  })
  .filter(({ fn, fieldType }) => isRelationId(fn, fieldType))
  .map(({ fn }) => {
    const relatedEntity = fn.replace(/_id$/, ''); // state
    const camel = h.changeCase.camel(relatedEntity); // state
    return { fn, relatedEntity, camel };
  });
const includeObj = fkFields.length
  ? '{ ' + fkFields.map(fk => fk.camel + ': true').join(', ') + ' }'
  : null;
function normalizeFieldType(fieldType, fieldName) {
  const raw = (fieldType || 'string').trim().toLowerCase().replace(/\?$/, '');
  if (/phone|mobile/.test(fieldName.toLowerCase())) return 'string';
  if (raw === 'number' || raw === 'numner') return 'number';
  if (raw === 'boolean') return 'boolean';
  if (raw === 'json') return 'json';
  return 'string';
}
function isImageField(fieldName) {
  return fieldName.trim().toLowerCase().startsWith('image');
}
const searchableFields = apiFields
  .map((field) => {
    const fieldName = field.split(':')[0].trim();
    const prismaField = h.changeCase.camel(fieldName);
    const fieldType = normalizeFieldType(field.split(':')[1], fieldName);
    return { fieldName, prismaField, fieldType };
  })
  .filter(
    (f) =>
      f.fieldType !== 'number' &&
      f.fieldType !== 'boolean' &&
      f.fieldType !== 'json' &&
      !isImageField(f.fieldName)
  );
const searchablePrismaFields = searchableFields.map((f) => f.prismaField);
const searchConfigKey = 'search/' + name + '-search.json';
const fallbackSearchLiteral =
  searchablePrismaFields.length > 0
    ? searchablePrismaFields.map((f) => "'" + f + "'").join(', ')
    : "'id'";
const allowlistLiteral =
  searchablePrismaFields.length > 0
    ? searchablePrismaFields.map((f) => "'" + f + "'").join(', ')
    : "'id'";
%>
/**
 * <%= pascalEntity %> Repository
 * Data access layer for <%= entity %> operations.
 */

import { BaseRepository } from './base.repository';
import prisma from '../databases/prisma/prisma.client';
import { <%= pascal %>, Prisma, <%= statusEnum %> } from '@prisma/client';
import { logger } from '@config/logger';
import { RecordApprovalStatus } from '@application/constants';
import {
  withApprovedOnly,
  withApprovedOrPending,
} from '@application/helpers/record-approval.helper';
import { withNotDeleted } from './soft-delete.helper';
import { buildSearchOrFromJson } from '@helpers/search-config.helper';

const SEARCH_CONFIG_KEY = '<%= searchConfigKey %>';
const FALLBACK_SEARCH_FIELDS = [<%- fallbackSearchLiteral %>] as const;
const SEARCH_FIELD_ALLOWLIST = new Set([<%- allowlistLiteral %>]);

export type <%= pascalEntity %>ListFilter = {
  search?: string;
  status?: <%= statusEnum %> | string;
<% if (hasParentId) { %>
  parentId?: number | null;
<% } %>
  sortBy?: string;
  sortOrder?: string;
  includePendingApproval?: boolean;
};

/** Maps API sort fields to Prisma order-by columns */
const SORT_FIELD_MAP: Record<string, keyof Prisma.<%= pascal %>OrderByWithRelationInput> = {
  id: 'id',
<% apiFields.forEach(field => {
  const fieldName = field.split(':')[0].trim();
  const prismaField = h.changeCase.camel(fieldName);
%>
  <%= fieldName %>: '<%= prismaField %>',
<% if (fieldName !== prismaField) { %>
  <%= prismaField %>: '<%= prismaField %>',
<% } %>
<% }) %>
  createdAt: 'createdAt',
  created_at: 'createdAt',
  updatedAt: 'updatedAt',
  updated_at: 'updatedAt',
};

/** Resolve list sort options into a Prisma order-by clause */
function resolveOrderBy(
  sortBy?: string,
  sortOrder?: string,
): Prisma.<%= pascal %>OrderByWithRelationInput {
  const order = (sortOrder?.toLowerCase() === 'desc' ? 'desc' : 'asc') as Prisma.SortOrder;
  const field = sortBy ? SORT_FIELD_MAP[sortBy] : undefined;
  return field ? { [field]: order } : { <%= defaultSortPrisma %>: 'asc' };
}

/** Normalize API status values to Prisma status enum */
function normalizeStatus(status: string): <%= statusEnum %> | undefined {
  const normalized = status.trim().toUpperCase();
  return normalized in <%= statusEnum %> ? (normalized as <%= statusEnum %>) : undefined;
}

/** Repository for <%= entity %> CRUD queries */
export class <%= pascal %>Repository extends BaseRepository<<%= pascal %>> {
  /** Initialize repository against the <%= prismaDelegate %> Prisma model */
  constructor() {
    super('<%= prismaDelegate %>');
  }

  private async buildListWhere(filter?: <%= pascalEntity %>ListFilter): Promise<Prisma.<%= pascal %>WhereInput> {
    const where = filter?.includePendingApproval
      ? withApprovedOrPending<Prisma.<%= pascal %>WhereInput>({})
      : withApprovedOnly<Prisma.<%= pascal %>WhereInput>({});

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

<% if (hasParentId) { %>
    if (filter?.parentId !== undefined) {
      where.parentId = filter.parentId;
    }

<% } %>
    return where;
  }

  async findById(id: number | string): Promise<<%= pascal %> | null> {
    try {
      const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
      return await prisma.<%= prismaDelegate %>.findFirst({
        where: withApprovedOnly({
          id: recordId,
          status: <%= statusEnum %>.ACTIVE,
        }),
<% if (includeObj) { %>
        include: <%- includeObj %>,
<% } %>
      });
    } catch (error) {
      logger.error({ error }, 'Error finding <%= entity %> by ID:');
      throw error;
    }
  }

  async findByIdIncludingInactive(id: number | string): Promise<<%= pascal %> | null> {
    const recordId = typeof id === 'string' ? parseInt(id, 10) : id;
    if (!Number.isInteger(recordId) || recordId <= 0) {
      return null;
    }

    try {
      return await prisma.<%= prismaDelegate %>.findFirst({
        where: withApprovedOnly({ id: recordId }),
<% if (includeObj) { %>
        include: <%- includeObj %>,
<% } %>
      });
    } catch (error) {
      logger.error({ error }, 'Error finding <%= entity %> by ID including inactive:');
      throw error;
    }
  }

  async findByIdUnscoped(id: number): Promise<<%= pascal %> | null> {
    try {
      return await prisma.<%= prismaDelegate %>.findUnique({ where: { id } });
    } catch (error) {
      logger.error({ error }, 'Error finding <%= entity %> by ID unscoped:');
      throw error;
    }
  }

  /**
   * Find records with pagination
   */
  async findWithPagination(page: number = 1, limit: number = 10, filter?: <%= pascalEntity %>ListFilter) {
    try {
      const skip = (page - 1) * limit;
      const where = await this.buildListWhere(filter);
      const orderBy = resolveOrderBy(filter?.sortBy, filter?.sortOrder);

      const [data, total] = await Promise.all([
        prisma.<%= prismaDelegate %>.findMany({
          where,
          skip,
          take: limit,
          orderBy,
<% if (includeObj) { %>
          include: <%- includeObj %>,
<% } %>
        }),
        prisma.<%= prismaDelegate %>.count({ where }),
      ]);

      return { data, total, page, limit, pages: Math.ceil(total / limit) };
    } catch (error) {
      logger.error({ error }, 'Error finding <%= entity %> records with pagination:');
      throw error;
    }
  }

  /**
   * Find all records matching filters for Excel export (no pagination)
   */
  async findForExport(filter?: <%= pascalEntity %>ListFilter): Promise<<%= pascal %>[]> {
    try {
      return await prisma.<%= prismaDelegate %>.findMany({
        where: await this.buildListWhere(filter),
        orderBy: resolveOrderBy(filter?.sortBy, filter?.sortOrder),
        take: 10_000,
<% if (includeObj) { %>
        include: <%- includeObj %>,
<% } %>
      });
    } catch (error) {
      logger.error({ error }, 'Error finding <%= entity %> records for export:');
      throw error;
    }
  }

  /**
   * Find active records with optional search/sort/pagination
   */
  async findActive(
    page: number = 1,
    limit: number = 10,
    filter?: Omit<<%= pascalEntity %>ListFilter, 'status'>
  ) {
    return this.findWithPagination(page, limit, {
      ...filter,
      status: <%= statusEnum %>.ACTIVE,
      includePendingApproval: false,
    });
  }

  /**
   * Create <%= entity %>
   */
  async create(data: Prisma.<%= pascal %>CreateInput): Promise<<%= pascal %>> {
    try {
      return await prisma.<%= prismaDelegate %>.create({ data });
    } catch (error) {
      logger.error({ error }, 'Error creating <%= entity %>:');
      throw error;
    }
  }

  /**
   * Update <%= entity %>
   */
  async update(id: number, data: Prisma.<%= pascal %>UpdateInput): Promise<<%= pascal %>> {
    try {
      return await prisma.<%= prismaDelegate %>.update({ where: { id }, data });
    } catch (error) {
      logger.error({ error }, 'Error updating <%= entity %>:');
      throw error;
    }
  }

  /**
   * Soft delete <%= entity %> by setting deleted_at
   */
  async softDelete<%= pascalEntity %>(id: number): Promise<<%= pascal %>> {
    return super.softDelete(id);
  }

<% if (hasParentId) { %>
  /**
   * Find record with parent and children
   */
  async findWithHierarchy(id: number) {
    try {
      return await prisma.<%= prismaDelegate %>.findFirst({
        where: withApprovedOnly({ id }),
        include: {
          parent: true,
          children: {
            where: withApprovedOnly({ status: <%= statusEnum %>.ACTIVE }),
            orderBy: { <%= defaultSortPrisma %>: 'asc' },
          },
        },
      });
    } catch (error) {
      logger.error({ error }, 'Error finding <%= entity %> with hierarchy:');
      throw error;
    }
  }

  /**
   * Find direct children
   */
  async findChildren(parentId: number, activeOnly = false) {
    try {
      const where = withApprovedOnly<Prisma.<%= pascal %>WhereInput>({ parentId });

      if (activeOnly) {
        where.status = <%= statusEnum %>.ACTIVE;
      }

      return await prisma.<%= prismaDelegate %>.findMany({
        where,
        orderBy: { <%= defaultSortPrisma %>: 'asc' },
      });
    } catch (error) {
      logger.error({ error }, 'Error finding <%= entity %> children:');
      throw error;
    }
  }

  /**
   * Find root records (no parent)
   */
  async findRootRecords(activeOnly = false) {
    try {
      const where = withApprovedOnly<Prisma.<%= pascal %>WhereInput>({ parentId: null });

      if (activeOnly) {
        where.status = <%= statusEnum %>.ACTIVE;
      }

      return await prisma.<%= prismaDelegate %>.findMany({
        where,
        orderBy: { <%= defaultSortPrisma %>: 'asc' },
      });
    } catch (error) {
      logger.error({ error }, 'Error finding root <%= h.inflection.pluralize(entity) %>:');
      throw error;
    }
  }

  /**
   * Fetch all records for in-memory tree building
   */
  async findAllForTree(activeOnly = true) {
    try {
      return await prisma.<%= prismaDelegate %>.findMany({
        where: activeOnly
          ? withApprovedOnly({ status: <%= statusEnum %>.ACTIVE })
          : withApprovedOnly({}),
        orderBy: { <%= defaultSortPrisma %>: 'asc' },
      });
    } catch (error) {
      logger.error({ error }, 'Error finding <%= h.inflection.pluralize(entity) %> for tree:');
      throw error;
    }
  }

  /**
   * Check if record has children
   */
  async hasChildren(id: number): Promise<boolean> {
    try {
      const count = await prisma.<%= prismaDelegate %>.count({
        where: withApprovedOnly({ parentId: id }),
      });
      return count > 0;
    } catch (error) {
      logger.error({ error }, 'Error checking <%= entity %> children:');
      throw error;
    }
  }

<% } %>
<% if (hasCodeField) { %>
  /**
   * Check if code exists
   */
  async codeExists(code: string, excludeId?: number): Promise<boolean> {
    try {
      const codeField = '<%= h.changeCase.camel(apiFields.find(f => f.includes('code')).split(':')[0].trim()) %>';
      const where = withNotDeleted<Prisma.<%= pascal %>WhereInput>({
        [codeField]: code,
        recordApprovalStatus: { not: RecordApprovalStatus.REJECTED },
      } as Prisma.<%= pascal %>WhereInput);

      if (excludeId) {
        where.id = { not: excludeId };
      }

      const record = await prisma.<%= prismaDelegate %>.findFirst({ where });
      return record !== null;
    } catch (error) {
      logger.error({ error }, 'Error checking if <%= entity %> code exists:');
      throw error;
    }
  }

  /**
   * Find <%= entity %> by code including soft-deleted rows (for import upsert).
   */
  async findByCodeForImport(code: string): Promise<<%= pascal %> | null> {
    try {
      return await prisma.<%= prismaDelegate %>.findFirst({
        where: {
          <%= h.changeCase.camel(apiFields.find(f => f.includes('code')).split(':')[0].trim()) %>: code,
          recordApprovalStatus: { not: RecordApprovalStatus.REJECTED },
        },
        orderBy: { deletedAt: 'asc' },
      });
    } catch (error) {
      logger.error({ error }, 'Error finding <%= entity %> by code for import:');
      throw error;
    }
  }
<% } %>

<% if (hasNameField && !hasCodeField) { %>
  /**
   * Check if name exists
   */
  async nameExists(name: string, excludeId?: number): Promise<boolean> {
    try {
      const where = withNotDeleted<Prisma.<%= pascal %>WhereInput>({
        name,
        recordApprovalStatus: { not: RecordApprovalStatus.REJECTED },
      });

      if (excludeId) {
        where.id = { not: excludeId };
      }

      const record = await prisma.<%= prismaDelegate %>.findFirst({ where });
      return record !== null;
    } catch (error) {
      logger.error({ error }, 'Error checking if <%= entity %> name exists:');
      throw error;
    }
  }

  /**
   * Find <%= entity %> by name including soft-deleted rows (for import upsert).
   */
  async findByNameForImport(name: string): Promise<<%= pascal %> | null> {
    try {
      return await prisma.<%= prismaDelegate %>.findFirst({
        where: {
          name,
          recordApprovalStatus: { not: RecordApprovalStatus.REJECTED },
        },
        orderBy: { deletedAt: 'asc' },
      });
    } catch (error) {
      logger.error({ error }, 'Error finding <%= entity %> by name for import:');
      throw error;
    }
  }
<% } %>
}

/**
 * Singleton repository instance used across the application.
 */
const <%= h.changeCase.camel(entity) %>Repository = new <%= pascal %>Repository();

export default <%= h.changeCase.camel(entity) %>Repository;
