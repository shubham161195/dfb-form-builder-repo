import { APPROVAL_FEED_BUCKET, CassandraTables } from '@config/cassandra';
import {
  ApprovalAction,
  ApprovalRequestStatus,
  ApprovalStepStatus,
  ApproverType,
} from '@application/constants';
import type {
  ApprovalRequestChangeRecord,
  ApprovalRequestRecord,
  ApprovalStepRecord,
} from '@application/approval/approval-request.types';

/** A CQL statement paired with its bind parameters. */
export interface CqlStatement {
  query: string;
  params: unknown[];
}

/** Row shape as returned by the driver (snake_case columns; JSON stored as text). */
type ChangeUdtRow = {
  id: number;
  previous_data: string | null;
  proposed_data: string | null;
  changed_fields: string | null;
  storage_strategy: string | null;
} | null;

type StepUdtRow = {
  id: number;
  level: number;
  sequence: number;
  approver_type: string;
  approver_ref: string;
  assigned_user_id: number | null;
  acted_by_user_id: number | null;
  status: string;
  due_at: Date | null;
  acted_at: Date | null;
  comment: string | null;
};

const parseJson = (value: string | null | undefined): unknown => {
  if (value == null) {
    return null;
  }
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
};

const stringifyJson = (value: unknown): string | null =>
  value == null ? null : JSON.stringify(value);

/** Extract the lowercased email from a change's proposed data (for CREATE lookups). */
export const extractEmail = (proposedData: unknown): string | null => {
  if (proposedData && typeof proposedData === 'object' && !Array.isArray(proposedData)) {
    const email = (proposedData as Record<string, unknown>).email;
    if (typeof email === 'string' && email.length > 0) {
      return email.toLowerCase();
    }
  }
  return null;
};

const changeToUdt = (change: ApprovalRequestChangeRecord | null | undefined): ChangeUdtRow => {
  if (!change) {
    return null;
  }
  return {
    id: change.id,
    previous_data: stringifyJson(change.previousData ?? null),
    proposed_data: stringifyJson(change.proposedData ?? null),
    changed_fields: stringifyJson(change.changedFields ?? null),
    storage_strategy: change.storageStrategy ?? 'hybrid',
  };
};

const stepToUdt = (step: ApprovalStepRecord) => ({
  id: step.id,
  level: step.level,
  sequence: step.sequence,
  approver_type: step.approverType,
  approver_ref: step.approverRef,
  assigned_user_id: step.assignedUserId ?? null,
  acted_by_user_id: step.actedByUserId ?? null,
  status: step.status,
  due_at: step.dueAt ?? null,
  acted_at: step.actedAt ?? null,
  comment: step.comment ?? null,
});

const udtToChange = (
  udt: ChangeUdtRow,
  requestId: number
): ApprovalRequestChangeRecord | null => {
  if (!udt) {
    return null;
  }
  return {
    id: udt.id,
    requestId,
    previousData: parseJson(udt.previous_data),
    proposedData: parseJson(udt.proposed_data),
    changedFields: parseJson(udt.changed_fields),
    storageStrategy: udt.storage_strategy ?? 'hybrid',
  };
};

const udtToStep = (udt: StepUdtRow, requestId: number): ApprovalStepRecord => ({
  id: udt.id,
  requestId,
  level: udt.level,
  sequence: udt.sequence,
  approverType: udt.approver_type as ApproverType,
  approverRef: udt.approver_ref,
  assignedUserId: udt.assigned_user_id ?? null,
  actedByUserId: udt.acted_by_user_id ?? null,
  status: udt.status as ApprovalStepStatus,
  dueAt: udt.due_at ?? null,
  actedAt: udt.acted_at ?? null,
  comment: udt.comment ?? null,
});

/**
 * Convert a Cassandra row (from any of the denormalized request tables) into the
 * domain record. `maker`/`actedBy` relations are enriched separately (Prisma).
 */
export const rowToRequestRecord = (row: Record<string, unknown>): ApprovalRequestRecord => {
  const id = row.id as number;
  const steps = ((row.steps as StepUdtRow[] | null) ?? []).map((step) => udtToStep(step, id));
  const entityVersion = row.entity_version as string | null;

  return {
    id,
    requestNo: row.request_no as string,
    entityType: row.entity_type as string,
    entityId: (row.entity_id as number | null) ?? null,
    action: row.action as ApprovalAction,
    status: row.status as ApprovalRequestStatus,
    currentLevel: (row.current_level as number | null) ?? 1,
    menuRoute: row.menu_route as string,
    makerId: row.maker_id as number,
    makerComment: (row.maker_comment as string | null) ?? null,
    entityVersion: entityVersion ? BigInt(entityVersion) : null,
    appliedAt: (row.applied_at as Date | null) ?? null,
    cancelledAt: (row.cancelled_at as Date | null) ?? null,
    createdAt: (row.created_at as Date | null) ?? new Date(),
    updatedAt: (row.updated_at as Date | null) ?? new Date(),
    changes: udtToChange(row.changes as ChangeUdtRow, id),
    steps,
  };
};

// Column list shared by the four denormalized request tables (canonical order).
const SHARED_COLUMNS = [
  'id',
  'request_no',
  'entity_type',
  'entity_id',
  'action',
  'status',
  'current_level',
  'menu_route',
  'maker_id',
  'maker_comment',
  'entity_version',
  'email',
  'applied_at',
  'cancelled_at',
  'created_at',
  'updated_at',
  'changes',
  'steps',
] as const;

/** Values for the shared columns, in `SHARED_COLUMNS` order. */
const sharedValues = (record: ApprovalRequestRecord): unknown[] => [
  record.id,
  record.requestNo,
  record.entityType,
  record.entityId ?? null,
  record.action,
  record.status,
  record.currentLevel,
  record.menuRoute,
  record.makerId,
  record.makerComment ?? null,
  record.entityVersion != null ? record.entityVersion.toString() : null,
  extractEmail(record.changes?.proposedData),
  record.appliedAt ?? null,
  record.cancelledAt ?? null,
  record.createdAt,
  record.updatedAt,
  changeToUdt(record.changes),
  (record.steps ?? []).map(stepToUdt),
];

const insertStatement = (table: string, columns: readonly string[]): string => {
  const placeholders = columns.map(() => '?').join(', ');
  return `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${placeholders})`;
};

/**
 * Build the full set of upserts that persist a request into every denormalized
 * table. Cassandra INSERT is an upsert, so this is used for both create and
 * state-transition writes. The `by_entity` table is written only when the
 * request has a concrete entity_id (null cannot be a partition-key component).
 */
export const buildRequestWrite = (record: ApprovalRequestRecord): CqlStatement[] => {
  const base = sharedValues(record);
  const statements: CqlStatement[] = [
    {
      query: insertStatement(CassandraTables.approvalRequestById, SHARED_COLUMNS),
      params: base,
    },
    {
      query: insertStatement(CassandraTables.approvalRequestByType, SHARED_COLUMNS),
      params: base,
    },
    {
      query: insertStatement(CassandraTables.approvalRequestFeed, ['bucket', ...SHARED_COLUMNS]),
      params: [APPROVAL_FEED_BUCKET, ...base],
    },
  ];

  if (record.entityId != null) {
    statements.push({
      query: insertStatement(CassandraTables.approvalRequestByEntity, SHARED_COLUMNS),
      params: base,
    });
  }

  return statements;
};

/**
 * Delete the `by_entity` copy for a given (entity_type, entity_id) row. Used
 * when a request's entity_id changes (e.g. a create is applied and gains a real
 * id) so no stale denormalized row is left behind.
 */
export const buildByEntityDelete = (
  entityType: string,
  entityId: number,
  createdAt: Date,
  id: number
): CqlStatement => ({
  query: `DELETE FROM ${CassandraTables.approvalRequestByEntity} WHERE entity_type = ? AND entity_id = ? AND created_at = ? AND id = ?`,
  params: [entityType, entityId, createdAt, id],
});
