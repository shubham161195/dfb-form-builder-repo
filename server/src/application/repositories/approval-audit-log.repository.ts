import prisma from '../databases/prisma/prisma.client';
import { logger } from '@config/logger';
import cassandraService from '@helpers/cassandra.helper';
import { createTimeUuid } from '@helpers/time-uuid.helper';
import { CassandraTables } from '@config/cassandra';
import type {
  ApprovalAuditLogCreateInput,
  ApprovalAuditLogRecord,
} from '@application/approval/approval-audit-log.types';

/**
 * Approval Audit Log Repository
 * Data access layer for approval audit events in Cassandra
 */
export class ApprovalAuditLogRepository {
  private assertCassandraReady(): void {
    if (!cassandraService.isCassandraEnabled()) {
      throw new Error('SQLite is required for approval audit logs.');
    }
    if (!cassandraService.isReady()) {
      throw new Error('SQLite is not connected');
    }
  }

  /**
   * Persist an approval audit log event for a request.
   *
   * @param data
   */
  async create(data: ApprovalAuditLogCreateInput): Promise<ApprovalAuditLogRecord> {
    this.assertCassandraReady();

    try {
      const eventId = createTimeUuid();
      const createdAt = new Date();

      await cassandraService.execute(
        `INSERT INTO ${CassandraTables.approvalAuditLogByRequest} (
          request_id, event_id, event_type, actor_id, from_status, to_status, metadata, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          data.requestId,
          eventId,
          data.eventType,
          data.actorId ?? null,
          data.fromStatus ?? null,
          data.toStatus ?? null,
          data.metadata != null ? JSON.stringify(data.metadata) : null,
          createdAt,
        ]
      );

      return this.toRecord(
        {
          id: eventId.toString(),
          requestId: data.requestId,
          eventType: data.eventType,
          actorId: data.actorId ?? null,
          fromStatus: data.fromStatus ?? null,
          toStatus: data.toStatus ?? null,
          metadata: data.metadata ?? null,
          createdAt,
        },
        null
      );
    } catch (error) {
      logger.error({ error, data }, 'Error creating approval audit log in Cassandra');
      throw error;
    }
  }

  /**
   * Find audit log entries for an approval request in chronological order.
   *
   * @param requestId
   */
  async findByRequestId(requestId: number): Promise<ApprovalAuditLogRecord[]> {
    this.assertCassandraReady();

    try {
      // Clustered by event_id (TimeUuid) ASC → chronological order preserved.
      const result = await cassandraService.execute(
        `SELECT * FROM ${CassandraTables.approvalAuditLogByRequest} WHERE request_id = ?`,
        [requestId]
      );

      const logs = result.rows.map((row) => ({
        id: String(row.event_id),
        requestId: row.request_id as number,
        eventType: row.event_type as string,
        actorId: (row.actor_id as number | null) ?? null,
        fromStatus: (row.from_status as string | null) ?? null,
        toStatus: (row.to_status as string | null) ?? null,
        metadata: row.metadata ? JSON.parse(row.metadata as string) : null,
        createdAt: (row.created_at as Date | null) ?? new Date(),
      }));

      const actorIds = [
        ...new Set(
          logs
            .map((log) => log.actorId)
            .filter((actorId): actorId is number => typeof actorId === 'number')
        ),
      ];

      const actors =
        actorIds.length > 0
          ? await prisma.userMaster.findMany({
              where: { id: { in: actorIds } },
              select: { id: true, name: true, email: true },
            })
          : [];

      const actorById = new Map(actors.map((actor) => [actor.id, actor]));

      return logs.map((log) =>
        this.toRecord(log, log.actorId ? actorById.get(log.actorId) ?? null : null)
      );
    } catch (error) {
      logger.error({ error, requestId }, 'Error fetching approval audit logs from Cassandra');
      throw error;
    }
  }

  private toRecord(
    log: {
      id: string;
      requestId: number;
      eventType: string;
      actorId?: number | null;
      fromStatus?: string | null;
      toStatus?: string | null;
      metadata?: unknown;
      createdAt?: Date;
    },
    actor?: { id: number; name: string; email: string } | null
  ): ApprovalAuditLogRecord {
    return {
      id: log.id,
      requestId: log.requestId,
      eventType: log.eventType,
      actorId: log.actorId ?? null,
      fromStatus: log.fromStatus ?? null,
      toStatus: log.toStatus ?? null,
      metadata: log.metadata ?? null,
      createdAt: log.createdAt ?? new Date(),
      actor: actor ?? null,
    };
  }
}

export default new ApprovalAuditLogRepository();
