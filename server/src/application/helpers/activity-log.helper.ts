import { CassandraTables } from '@config/cassandra';
import { logger } from '@config/logger';
import cassandraService from '@helpers/cassandra.helper';
import { createTimeUuid } from '@helpers/time-uuid.helper';

export type ActivityLogLevel = 'info' | 'warn' | 'error';

export type ActivityLogInput = {
  action: string;
  module?: string;
  entityType?: string;
  entityId?: number | null;
  actorId?: number | null;
  message: string;
  data?: Record<string, unknown> | null;
  level?: ActivityLogLevel;
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function assertValidInput(input: ActivityLogInput): void {
  if (!input.action || typeof input.action !== 'string') {
    throw new Error('logActivity requires a non-empty string action');
  }
  if (typeof input.message !== 'string' || input.message.length === 0) {
    throw new Error('logActivity requires a non-empty string message');
  }
  if (input.data != null && !isPlainObject(input.data)) {
    throw new Error('logActivity data must be a plain object when provided');
  }
}

async function writeToCassandra(params: {
  dayBucket: string;
  eventId: string;
  action: string;
  module: string | null;
  entityType: string | null;
  entityId: number | null;
  actorId: number | null;
  message: string;
  dataJson: string | null;
  level: ActivityLogLevel;
  createdAt: Date;
}): Promise<void> {
  if (!cassandraService.isCassandraEnabled() || !cassandraService.isReady()) {
    return;
  }

  await cassandraService.execute(
    `INSERT INTO ${CassandraTables.activityLogByDay} (
      day_bucket, event_id, action, module, entity_type, entity_id,
      actor_id, message, data, level, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      params.dayBucket,
      params.eventId,
      params.action,
      params.module,
      params.entityType,
      params.entityId,
      params.actorId,
      params.message,
      params.dataJson,
      params.level,
      params.createdAt,
    ]
  );
}

/**
 * Dual-write an application activity event to:
 * 1. Existing pino log files via `logger.info` / `logger.warn` / `logger.error`
 *    (`logs/<day>/info.log`, `error.log`, `combined.log`)
 * 2. Cassandra `activity_log_by_day` when enabled and connected (best-effort)
 *
 * Call from anywhere:
 * ```ts
 * await logActivity({
 *   action: 'USER_LOGIN',
 *   module: 'auth',
 *   actorId: 12,
 *   message: 'User logged in',
 *   data: { ip: '1.2.3.4' },
 * });
 * ```
 */
export async function logActivity(input: ActivityLogInput): Promise<void> {
  assertValidInput(input);

  const level: ActivityLogLevel = input.level ?? 'info';
  const createdAt = new Date();
  const dayBucket = createdAt.toISOString().split('T')[0];
  const eventId = createTimeUuid();
  const data = input.data ?? null;
  const dataJson = data != null ? JSON.stringify(data) : null;

  logger[level](
    {
      activity: true,
      eventId: eventId.toString(),
      action: input.action,
      module: input.module,
      entityType: input.entityType,
      entityId: input.entityId,
      actorId: input.actorId,
      data,
    },
    input.message
  );

  try {
    await writeToCassandra({
      dayBucket,
      eventId,
      action: input.action,
      module: input.module ?? null,
      entityType: input.entityType ?? null,
      entityId: input.entityId ?? null,
      actorId: input.actorId ?? null,
      message: input.message,
      dataJson,
      level,
      createdAt,
    });
  } catch (error) {
    logger.error({ error, action: input.action }, 'Failed to write activity log to SQLite');
  }
}
