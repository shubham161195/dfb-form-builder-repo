import prisma from '../databases/prisma/prisma.client';
import { getNextSequence } from '../databases/cassandra/cassandra-sequence';
import {
  buildByEntityDelete,
  buildRequestWrite,
  rowToRequestRecord,
} from '../databases/cassandra/mappers/approval-request.mapper';
import { logger } from '@config/logger';
import cassandraService from '@helpers/cassandra.helper';
import { APPROVAL_FEED_BUCKET, CassandraTables } from '@config/cassandra';
import {
  ApprovalAction,
  ApprovalRequestStatus,
  ApprovalStepStatus,
  ApproverType,
} from '@application/constants';
import { Prisma } from '@prisma/client';
import type {
  ApprovalRequestRecord,
  ApprovalRequestWithRelations,
} from '@application/approval/approval-request.types';

/**
 * Approval request repository backed by Apache Cassandra.
 *
 * The data is denormalized across several query tables (see schema.cql). Every
 * write upserts the full record into all applicable tables via a logged batch so
 * the copies stay consistent. Reads target the table shaped for each access
 * pattern; secondary predicates that Cassandra cannot express are applied in the
 * application, preserving the exact semantics of the previous MongoDB queries.
 */
export class ApprovalRequestRepository {
  private assertCassandraReady(): void {
    if (!cassandraService.isCassandraEnabled()) {
      throw new Error('SQLite is required for approval requests.');
    }
    if (!cassandraService.isReady()) {
      throw new Error('SQLite is not connected');
    }
  }

  private async enrichWithUsers(
    records: ApprovalRequestRecord[]
  ): Promise<ApprovalRequestWithRelations[]> {
    const userIds = new Set<number>();

    for (const record of records) {
      userIds.add(record.makerId);
      for (const step of record.steps ?? []) {
        if (step.actedByUserId) {
          userIds.add(step.actedByUserId);
        }
      }
    }

    const users =
      userIds.size > 0
        ? await prisma.userMaster.findMany({
            where: { id: { in: [...userIds] } },
            select: { id: true, name: true, email: true },
          })
        : [];
    const userById = new Map(users.map((user) => [user.id, user]));

    return records.map((record) => ({
      ...record,
      maker: userById.get(record.makerId) ?? null,
      steps: (record.steps ?? []).map((step) => ({
        ...step,
        actedBy: step.actedByUserId ? userById.get(step.actedByUserId) ?? null : null,
      })),
    }));
  }

  /** Persist a record to every denormalized table (upsert). */
  private async writeRecord(record: ApprovalRequestRecord): Promise<void> {
    await cassandraService.batch(buildRequestWrite(record));
  }

  private async loadRecordById(id: number): Promise<ApprovalRequestRecord | null> {
    this.assertCassandraReady();
    const result = await cassandraService.execute(
      `SELECT * FROM ${CassandraTables.approvalRequestById} WHERE id = ?`,
      [id]
    );
    const row = result.first();
    return row ? rowToRequestRecord(row) : null;
  }

  /**
   * Find approval request by ID with maker and step relations.
   *
   * @param id
   */
  async findById(id: number): Promise<ApprovalRequestWithRelations | null> {
    try {
      const record = await this.loadRecordById(id);
      if (!record) {
        return null;
      }
      const [enriched] = await this.enrichWithUsers([record]);
      return enriched;
    } catch (error) {
      logger.error({ error }, `Error finding approval request ${id}:`);
      throw error;
    }
  }

  /**
   * Find a pending approval request that conflicts with the given entity and action.
   *
   * @param entityType
   * @param entityId
   * @param action
   */
  async findPendingConflict(
    entityType: string,
    entityId: number | null | undefined,
    action: ApprovalAction
  ) {
    if (entityId == null) {
      return null;
    }

    try {
      this.assertCassandraReady();
      const result = await cassandraService.execute(
        `SELECT * FROM ${CassandraTables.approvalRequestByEntity} WHERE entity_type = ? AND entity_id = ?`,
        [entityType, entityId]
      );
      const match = result.rows
        .map(rowToRequestRecord)
        .find(
          (record) =>
            record.action === action && record.status === ApprovalRequestStatus.PENDING
        );
      return match ?? null;
    } catch (error) {
      logger.error({ error }, 'Error finding conflicting approval request:');
      throw error;
    }
  }

  /**
   * Find pending approval requests for the given entity IDs.
   *
   * @param entityType
   * @param entityIds
   */
  async findPendingByEntityIds(entityType: string, entityIds: number[]) {
    if (entityIds.length === 0) {
      return [];
    }

    try {
      this.assertCassandraReady();
      const result = await cassandraService.execute(
        `SELECT * FROM ${CassandraTables.approvalRequestByEntity} WHERE entity_type = ? AND entity_id IN ?`,
        [entityType, entityIds]
      );
      const records = result.rows
        .map(rowToRequestRecord)
        .filter((record) => record.status === ApprovalRequestStatus.PENDING)
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      return this.enrichWithUsers(records);
    } catch (error) {
      logger.error({ error }, 'Error finding pending approvals by entity ids:');
      throw error;
    }
  }

  /**
   * Find the latest approval request per entity ID.
   *
   * @param entityType
   * @param entityIds
   */
  async findLatestByEntityIds(entityType: string, entityIds: number[]) {
    if (entityIds.length === 0) {
      return [];
    }

    try {
      this.assertCassandraReady();
      const result = await cassandraService.execute(
        `SELECT * FROM ${CassandraTables.approvalRequestByEntity} WHERE entity_type = ? AND entity_id IN ?`,
        [entityType, entityIds]
      );

      const records = result.rows
        .map(rowToRequestRecord)
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

      const latestByEntityId = new Map<number, ApprovalRequestRecord>();
      for (const record of records) {
        if (record.entityId == null || latestByEntityId.has(record.entityId)) {
          continue;
        }
        latestByEntityId.set(record.entityId, record);
      }

      return this.enrichWithUsers(Array.from(latestByEntityId.values()));
    } catch (error) {
      logger.error({ error }, 'Error finding latest approvals by entity ids:');
      throw error;
    }
  }

  /**
   * Find pending create approval requests for an entity type.
   *
   * @param entityType
   * @param menuRoute
   */
  async findPendingCreates(entityType: string, menuRoute?: string) {
    try {
      this.assertCassandraReady();
      const result = await cassandraService.execute(
        `SELECT * FROM ${CassandraTables.approvalRequestByType} WHERE entity_type = ?`,
        [entityType]
      );
      const records = result.rows
        .map(rowToRequestRecord)
        .filter(
          (record) =>
            record.action === ApprovalAction.CREATE &&
            record.status === ApprovalRequestStatus.PENDING &&
            record.entityId == null &&
            (menuRoute ? record.menuRoute === menuRoute : true)
        )
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      return this.enrichWithUsers(records);
    } catch (error) {
      logger.error({ error }, 'Error finding pending create approvals:');
      throw error;
    }
  }

  /**
   * Find a pending create approval request by proposed email.
   *
   * @param entityType
   * @param email
   */
  async findPendingCreateByEmail(entityType: string, email: string) {
    try {
      this.assertCassandraReady();
      const target = email.toLowerCase();
      const result = await cassandraService.execute(
        `SELECT * FROM ${CassandraTables.approvalRequestByType} WHERE entity_type = ?`,
        [entityType]
      );
      const match = result.rows
        .map(rowToRequestRecord)
        .find(
          (record) =>
            record.action === ApprovalAction.CREATE &&
            record.status === ApprovalRequestStatus.PENDING &&
            typeof (record.changes?.proposedData as Record<string, unknown> | null)?.email ===
              'string' &&
            String(
              (record.changes?.proposedData as Record<string, unknown>).email
            ).toLowerCase() === target
        );
      return match ?? null;
    } catch (error) {
      logger.error({ error }, 'Error finding pending create by email:');
      throw error;
    }
  }

  /**
   * List approval requests with optional filters and pagination.
   *
   * @param filters
   */
  async list(filters: {
    status?: ApprovalRequestStatus;
    makerId?: number;
    menuRoute?: string;
    page?: number;
    limit?: number;
  }) {
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 10;
    const skip = (page - 1) * limit;

    try {
      this.assertCassandraReady();
      // Cassandra has no ad-hoc filtering, OFFSET, or cheap COUNT. The approval
      // feed is a bounded governance workload, so we read the (newest-first)
      // feed partition and apply the optional filters + offset pagination +
      // total count in the application, preserving the previous API contract.
      const result = await cassandraService.execute(
        `SELECT * FROM ${CassandraTables.approvalRequestFeed} WHERE bucket = ?`,
        [APPROVAL_FEED_BUCKET]
      );

      const filtered = result.rows.map(rowToRequestRecord).filter((record) => {
        if (filters.status && record.status !== filters.status) {
          return false;
        }
        if (filters.makerId && record.makerId !== filters.makerId) {
          return false;
        }
        if (filters.menuRoute && record.menuRoute !== filters.menuRoute) {
          return false;
        }
        return true;
      });

      // Feed is already clustered created_at DESC, but re-sort defensively.
      filtered.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

      const total = filtered.length;
      const pageRecords = filtered.slice(skip, skip + limit);
      const data = await this.enrichWithUsers(pageRecords);

      return { data, total, page, limit, pages: Math.ceil(total / limit) };
    } catch (error) {
      logger.error({ error }, 'Error listing approval requests:');
      throw error;
    }
  }

  /**
   * Create a pending approval request with initial change and step records.
   *
   * @param data
   */
  async createPendingRequest(data: {
    requestNo: string;
    entityType: string;
    entityId?: number | null;
    action: ApprovalAction;
    menuRoute: string;
    makerId: number;
    makerComment?: string;
    entityVersion?: bigint;
    previousData?: Prisma.InputJsonValue;
    proposedData: Prisma.InputJsonValue;
    changedFields?: Prisma.InputJsonValue;
    approverType: ApproverType;
    approverRef: string;
  }) {
    this.assertCassandraReady();
    const requestId = await getNextSequence('approval_request_id');
    const changeId = await getNextSequence('approval_request_change_id');
    const stepId = await getNextSequence('approval_step_id');
    const now = new Date();

    const record: ApprovalRequestRecord = {
      id: requestId,
      requestNo: data.requestNo,
      entityType: data.entityType,
      entityId: data.entityId ?? null,
      action: data.action,
      status: ApprovalRequestStatus.PENDING,
      currentLevel: 1,
      menuRoute: data.menuRoute,
      makerId: data.makerId,
      makerComment: data.makerComment ?? null,
      entityVersion: data.entityVersion ?? null,
      appliedAt: null,
      cancelledAt: null,
      createdAt: now,
      updatedAt: now,
      changes: {
        id: changeId,
        requestId,
        previousData: data.previousData ?? null,
        proposedData: data.proposedData,
        changedFields: data.changedFields ?? null,
        storageStrategy: 'hybrid',
      },
      steps: [
        {
          id: stepId,
          requestId,
          level: 1,
          sequence: 1,
          approverType: data.approverType,
          approverRef: data.approverRef,
          assignedUserId: null,
          actedByUserId: null,
          status: ApprovalStepStatus.PENDING,
          dueAt: null,
          actedAt: null,
          comment: null,
        },
      ],
    };

    await this.writeRecord(record);
    const [enriched] = await this.enrichWithUsers([record]);
    return enriched;
  }

  /**
   * Create an auto-approved approval request after direct apply.
   *
   * @param data
   */
  async createApprovedRequest(data: {
    requestNo: string;
    entityType: string;
    entityId: number;
    action: ApprovalAction;
    menuRoute: string;
    makerId: number;
    proposedData: Prisma.InputJsonValue;
    previousData?: Prisma.InputJsonValue;
  }) {
    this.assertCassandraReady();
    const requestId = await getNextSequence('approval_request_id');
    const changeId = await getNextSequence('approval_request_change_id');
    const stepId = await getNextSequence('approval_step_id');
    const now = new Date();

    const record: ApprovalRequestRecord = {
      id: requestId,
      requestNo: data.requestNo,
      entityType: data.entityType,
      entityId: data.entityId,
      action: data.action,
      status: ApprovalRequestStatus.APPROVED,
      currentLevel: 1,
      menuRoute: data.menuRoute,
      makerId: data.makerId,
      makerComment: null,
      entityVersion: null,
      appliedAt: now,
      cancelledAt: null,
      createdAt: now,
      updatedAt: now,
      changes: {
        id: changeId,
        requestId,
        previousData: data.previousData ?? null,
        proposedData: data.proposedData,
        changedFields: null,
        storageStrategy: 'hybrid',
      },
      steps: [
        {
          id: stepId,
          requestId,
          level: 1,
          sequence: 1,
          approverType: ApproverType.MENU_PERMISSION,
          approverRef: data.menuRoute,
          assignedUserId: null,
          actedByUserId: data.makerId,
          status: ApprovalStepStatus.APPROVED,
          dueAt: null,
          actedAt: now,
          comment: null,
        },
      ],
    };

    await this.writeRecord(record);
    const [enriched] = await this.enrichWithUsers([record]);
    return enriched;
  }

  /**
   * Load an approval request by ID for workflow actions.
   *
   * @param id
   */
  async lockById(id: number) {
    // Cassandra has no row locks; concurrency is guarded at the service layer
    // (status checks + optimistic version). Behaviorally equivalent to a read.
    return this.findById(id);
  }

  private async persistUpdate(record: ApprovalRequestRecord, previousEntityId: number | null) {
    const statements = buildRequestWrite(record);
    // If the entity_id changed away from a concrete value, drop its stale
    // by_entity copy so it is not returned by entity-scoped queries.
    if (
      previousEntityId != null &&
      previousEntityId !== record.entityId
    ) {
      statements.push(
        buildByEntityDelete(record.entityType, previousEntityId, record.createdAt, record.id)
      );
    }
    await cassandraService.batch(statements);
  }

  /**
   * Mark an approval request as approved and optionally set the applied entity ID.
   *
   * @param id
   * @param entityId
   */
  async markApproved(id: number, entityId: number | null | undefined) {
    this.assertCassandraReady();
    const record = await this.loadRecordById(id);
    if (!record) {
      throw new Error(`Approval request ${id} not found`);
    }

    const previousEntityId = record.entityId;
    record.status = ApprovalRequestStatus.APPROVED;
    if (entityId != null) {
      record.entityId = entityId;
    }
    record.appliedAt = new Date();
    record.updatedAt = new Date();

    await this.persistUpdate(record, previousEntityId);
    const [enriched] = await this.enrichWithUsers([record]);
    return enriched;
  }

  /**
   * Mark an approval request as rejected.
   *
   * @param id
   */
  async markRejected(id: number) {
    this.assertCassandraReady();
    const record = await this.loadRecordById(id);
    if (!record) {
      throw new Error(`Approval request ${id} not found`);
    }

    record.status = ApprovalRequestStatus.REJECTED;
    record.updatedAt = new Date();

    await this.persistUpdate(record, record.entityId);
    const [enriched] = await this.enrichWithUsers([record]);
    return enriched;
  }

  /**
   * Mark an approval request as cancelled.
   *
   * @param id
   */
  async markCancelled(id: number) {
    this.assertCassandraReady();
    const record = await this.loadRecordById(id);
    if (!record) {
      throw new Error(`Approval request ${id} not found`);
    }

    record.status = ApprovalRequestStatus.CANCELLED;
    record.cancelledAt = new Date();
    record.updatedAt = new Date();

    await this.persistUpdate(record, record.entityId);
    const [enriched] = await this.enrichWithUsers([record]);
    return enriched;
  }

  /**
   * Approve the current pending step on an approval request.
   *
   * @param requestId
   * @param stepId
   * @param actorId
   * @param comment
   */
  async approveCurrentStep(
    requestId: number,
    stepId: number,
    actorId: number,
    comment: string | undefined
  ) {
    this.assertCassandraReady();
    const record = await this.loadRecordById(requestId);
    if (!record) {
      throw new Error(`Approval request ${requestId} not found`);
    }

    record.steps = (record.steps ?? []).map((step) =>
      step.id === stepId
        ? {
            ...step,
            status: ApprovalStepStatus.APPROVED,
            actedByUserId: actorId,
            actedAt: new Date(),
            comment: comment ?? null,
          }
        : step
    );
    record.updatedAt = new Date();

    await this.persistUpdate(record, record.entityId);
  }

  /**
   * Reject the current pending step and skip remaining steps.
   *
   * @param requestId
   * @param stepId
   * @param actorId
   * @param comment
   */
  async rejectCurrentStep(
    requestId: number,
    stepId: number,
    actorId: number,
    comment: string | undefined
  ) {
    this.assertCassandraReady();
    const record = await this.loadRecordById(requestId);
    if (!record) {
      throw new Error(`Approval request ${requestId} not found`);
    }

    record.steps = (record.steps ?? []).map((step) => {
      if (step.status === ApprovalStepStatus.PENDING && step.id !== stepId) {
        return { ...step, status: ApprovalStepStatus.SKIPPED };
      }
      if (step.id === stepId) {
        return {
          ...step,
          status: ApprovalStepStatus.REJECTED,
          actedByUserId: actorId,
          actedAt: new Date(),
          comment: comment ?? null,
        };
      }
      return step;
    });
    record.updatedAt = new Date();

    await this.persistUpdate(record, record.entityId);
  }

  /**
   * Generate the next sequential approval request number for the current year.
   */
  async getNextRequestNo(): Promise<string> {
    this.assertCassandraReady();
    const year = new Date().getFullYear();
    const prefix = `APR-${year}-`;
    const sequence = await getNextSequence(`approval_request_no_${year}`);
    return `${prefix}${String(sequence).padStart(6, '0')}`;
  }
}

export default new ApprovalRequestRepository();
