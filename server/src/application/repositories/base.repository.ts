/**
 * Base Repository
 * Provides common CRUD operations shared by all entity repositories.
 */

import prisma from '../databases/prisma/prisma.client';
import { Prisma, PrismaClient } from '@prisma/client';
import { logger } from '@config/logger';
import { softDeleteData, withNotDeleted } from './soft-delete.helper';
import {
  auditCreateTimestamps,
  auditUpdateTimestamp,
  unixTimestamp,
} from '@application/helpers/date.helper';

/**
 * Names of the model delegates exposed on the Prisma client
 * (e.g. `'userMaster'`, `'role'`). `$`-prefixed client methods such as
 * `$transaction` and `$connect` are excluded because they are not delegates.
 * Constraining the constructor argument to this union turns a mistyped model
 * name into a compile-time error instead of a runtime crash.
 */
export type PrismaModelName = {
  [K in keyof PrismaClient]: PrismaClient[K] extends { findMany: unknown } ? K : never;
}[keyof PrismaClient];

/**
 * Structural view of the Prisma model-delegate operations the base repository
 * relies on, expressed in terms of the bound entity type `T`. Prisma does not
 * export a single generic delegate type, so this interface is what lets
 * `this.model` be strongly typed (returning `T` / `T[]`) instead of `any`.
 * Argument objects stay loose because each public method below wraps them in
 * the precise `Prisma.Args<T, …>` types that callers actually see.
 */
export interface ModelDelegate<T> {
  findUnique(args: object): Promise<T | null>;
  findFirst(args: object): Promise<T | null>;
  findMany(args?: object): Promise<T[]>;
  create(args: object): Promise<T>;
  createMany(args: object): Promise<Prisma.BatchPayload>;
  update(args: object): Promise<T>;
  updateMany(args: object): Promise<Prisma.BatchPayload>;
  delete(args: object): Promise<T>;
  deleteMany(args: object): Promise<Prisma.BatchPayload>;
  upsert(args: object): Promise<T>;
  count(args?: object): Promise<number>;
}

export abstract class BaseRepository<T, TModelName extends PrismaModelName = PrismaModelName> {
  /** Prisma model name used for logging and dynamic lookup */
  protected modelName: TModelName;

  /** Resolve delegates lazily because generated models can arrive after startup. */
  protected get model(): ModelDelegate<T> {
    const delegate = prisma[this.modelName] as unknown as ModelDelegate<T> | undefined;
    if (!delegate) {
      throw new Error(`Model ${String(this.modelName)} not found in Prisma client`);
    }
    return delegate;
  }

  /**
   * Bind repository to a Prisma model delegate.
   */
  constructor(modelName: TModelName) {
    this.modelName = modelName;
  }

  /**
   * Coerce an id to a positive integer, rejecting non-numeric input early
   * (e.g. `parseInt('abc')` → `NaN`) rather than passing it to Prisma.
   */
  protected parseId(id: number | string): number {
    const parsed = typeof id === 'string' ? parseInt(id, 10) : id;
    if (!Number.isInteger(parsed)) {
      throw new Error(`Invalid ${this.modelName} id: ${String(id)}`);
    }
    return parsed;
  }

  /**
   * Find a record by ID
   */
  async findById(
    id: number | string,
    options?: Prisma.Args<T, 'findUnique'>['select'] | Prisma.Args<T, 'findUnique'>['include']
  ): Promise<T | null> {
    try {
      const query: any = { where: { id: this.parseId(id) } };

      if (options) {
        if ('select' in options) {
          query.select = options;
        } else {
          query.include = options;
        }
      }

      return await this.model.findUnique(query);
    } catch (error) {
      logger.error({ error }, `Error finding ${this.modelName} by ID:`);
      throw error;
    }
  }

  /**
   * Find the first record matching the query
   */
  async findOne(query: Prisma.Args<T, 'findFirst'>): Promise<T | null> {
    try {
      return await this.model.findFirst(query);
    } catch (error) {
      logger.error({ error }, `Error finding ${this.modelName}:`);
      throw error;
    }
  }

  /**
   * Find all records matching the query
   */
  async findAll(query?: Prisma.Args<T, 'findMany'>): Promise<T[]> {
    try {
      return await this.model.findMany(query || {});
    } catch (error) {
      logger.error({ error }, `Error finding all ${this.modelName}:`);
      throw error;
    }
  }

  /**
   * Find records with pagination.
   * Parameter types are intentionally loose so domain repositories may override
   * with `(page, limit, filter)` without TS2416 signature conflicts.
   */
  async findWithPagination(
    where?: any,
    orderBy?: any,
    page: any = 1,
    limit: number = 10,
    include?: any
  ): Promise<{
    data: any[];
    total: number;
    page: number;
    limit: number;
    pages: number;
  }> {
    try {
      const skip = (page - 1) * limit;

      const query: any = {
        where: where || {},
        orderBy: orderBy || { id: 'asc' },
        skip,
        take: limit,
      };

      if (include) {
        query.include = include;
      }

      const [data, total] = await Promise.all([
        this.model.findMany(query),
        this.model.count({ where: where || {} }),
      ]);

      return {
        data,
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      };
    } catch (error) {
      logger.error({ error }, `Error finding paginated ${this.modelName}:`);
      throw error;
    }
  }

  /**
   * Create a new record
   */
  async create(data: Prisma.Args<T, 'create'>['data']): Promise<T> {
    try {
      const stamps = auditCreateTimestamps();
      const payload = {
        ...(data as object),
        createdAt: (data as { createdAt?: number }).createdAt ?? stamps.createdAt,
        updatedAt: (data as { updatedAt?: number }).updatedAt ?? stamps.updatedAt,
      } as Prisma.Args<T, 'create'>['data'];
      return await this.model.create({ data: payload });
    } catch (error) {
      logger.error({ error }, `Error creating ${this.modelName}:`);
      throw error;
    }
  }

  /**
   * Create multiple records
   */
  async createMany(data: Prisma.Args<T, 'createMany'>['data']): Promise<Prisma.BatchPayload> {
    try {
      const now = unixTimestamp();
      const payload = Array.isArray(data)
        ? data.map((row: Record<string, unknown>) => {
            const record = row as { createdAt?: number; updatedAt?: number };
            return {
              ...row,
              createdAt: record.createdAt ?? now,
              updatedAt: record.updatedAt ?? now,
            };
          })
        : {
            ...(data as object),
            createdAt: (data as { createdAt?: number }).createdAt ?? now,
            updatedAt: (data as { updatedAt?: number }).updatedAt ?? now,
          };
      return await this.model.createMany({ data: payload as Prisma.Args<T, 'createMany'>['data'] });
    } catch (error) {
      logger.error({ error }, `Error creating multiple ${this.modelName}:`);
      throw error;
    }
  }

  /**
   * Update a record by ID
   */
  async update(id: number | string, data: Prisma.Args<T, 'update'>['data']): Promise<T> {
    try {
      const stamps = auditUpdateTimestamp();
      const payload = {
        ...(data as object),
        updatedAt: (data as { updatedAt?: number }).updatedAt ?? stamps.updatedAt,
      } as Prisma.Args<T, 'update'>['data'];
      return await this.model.update({
        where: { id: this.parseId(id) },
        data: payload,
      });
    } catch (error) {
      logger.error({ error }, `Error updating ${this.modelName}:`);
      throw error;
    }
  }

  /**
   * Update multiple records
   */
  async updateMany(
    where: Prisma.Args<T, 'updateMany'>['where'],
    data: Prisma.Args<T, 'updateMany'>['data']
  ): Promise<Prisma.BatchPayload> {
    try {
      return await this.model.updateMany({ where, data });
    } catch (error) {
      logger.error({ error }, `Error updating multiple ${this.modelName}:`);
      throw error;
    }
  }

  /**
   * Soft delete a record by setting deleted_at
   */
  async softDelete(id: number | string): Promise<T> {
    try {
      return await this.model.update({
        where: { id: this.parseId(id) },
        data: softDeleteData(),
      });
    } catch (error) {
      logger.error({ error }, `Error soft deleting ${this.modelName}:`);
      throw error;
    }
  }

  /**
   * Merge not-deleted filter into a where clause
   */
  protected withNotDeleted<W extends Record<string, unknown>>(where: W = {} as W) {
    return withNotDeleted(where);
  }

  /**
   * Delete a record by ID
   */
  async delete(id: number | string): Promise<T> {
    try {
      return await this.model.delete({
        where: { id: this.parseId(id) },
      });
    } catch (error) {
      logger.error({ error }, `Error deleting ${this.modelName}:`);
      throw error;
    }
  }

  /**
   * Delete multiple records
   */
  async deleteMany(where: Prisma.Args<T, 'deleteMany'>['where']): Promise<Prisma.BatchPayload> {
    try {
      return await this.model.deleteMany({ where });
    } catch (error) {
      logger.error({ error }, `Error deleting multiple ${this.modelName}:`);
      throw error;
    }
  }

  /**
   * Count records matching the query
   */
  async count(where?: Prisma.Args<T, 'count'>['where']): Promise<number> {
    try {
      return await this.model.count({ where: where || {} });
    } catch (error) {
      logger.error({ error }, `Error counting ${this.modelName}:`);
      throw error;
    }
  }

  /**
   * Check if a record exists
   */
  async exists(where: Prisma.Args<T, 'findFirst'>['where']): Promise<boolean> {
    try {
      const result = await this.model.findFirst({ where });
      return result !== null;
    } catch (error) {
      logger.error({ error }, `Error checking existence of ${this.modelName}:`);
      throw error;
    }
  }

  /**
   * Upsert a record (update if exists, create if not)
   */
  async upsert(
    where: Prisma.Args<T, 'upsert'>['where'],
    create: Prisma.Args<T, 'upsert'>['create'],
    update: Prisma.Args<T, 'upsert'>['update']
  ): Promise<T> {
    try {
      return await this.model.upsert({ where, create, update });
    } catch (error) {
      logger.error({ error }, `Error upserting ${this.modelName}:`);
      throw error;
    }
  }
}
