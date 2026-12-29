/**
 * One-time data migration: MongoDB approval collections → Apache Cassandra.
 *
 * Prerequisites:
 *   1. SQLite schema applied: `npm run sqlite:init`
 *   2. SQLite database available at SQLITE_PATH
 *   3. Source MongoDB still available (install driver once if needed):
 *        npm install mongodb --no-save
 *
 * Usage:
 *   npm run migrate:approval-from-mongodb
 *
 * Environment (source):
 *   MONGO_URI          default mongodb://localhost:27017
 *   MONGO_DB_NAME      default node_app
 *
 * The app itself has no MongoDB dependency. This script loads `mongodb` only
 * at runtime so the one-time cutover can read the legacy document store.
 *
 * Idempotent: re-running upserts the same logical keys (request id, policy
 * partition, counter value, audit event TimeUUID derived from createdAt).
 */

import { createTimeUuid } from '@helpers/time-uuid.helper';

import {
  ApprovalAction,
  ApprovalMode,
  ApprovalRequestStatus,
  ApprovalStepStatus,
  ApproverType,
} from '@application/constants';
import { CassandraTables } from '@config/cassandra';
import { ensureSequenceAtLeast } from '../cassandra-sequence';
import { buildRequestWrite } from '../mappers/approval-request.mapper';
import cassandraService from '@helpers/cassandra.helper';
import type {
  ApprovalRequestChangeRecord,
  ApprovalRequestRecord,
  ApprovalStepRecord,
} from '@application/approval/approval-request.types';

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017';
const MONGO_DB_NAME = process.env.MONGO_DB_NAME || 'node_app';

const COLLECTIONS = {
  approvalRequests: 'approval_requests',
  approvalPolicies: 'approval_policies',
  auditLogs: 'audit_logs',
  counters: 'counters',
} as const;

type MongoDoc = Record<string, unknown>;

// Loose shape so this script does not require `@types/mongodb` in package.json.
type MongoCollection = {
  find: (q?: object) => { toArray: () => Promise<MongoDoc[]> };
};

type MongoDb = {
  collection: (name: string) => MongoCollection;
};

type MongoClientLike = {
  connect: () => Promise<unknown>;
  db: (name: string) => MongoDb;
  close: () => Promise<unknown>;
};

function createMongoClient(uri: string): MongoClientLike {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mongodb = require('mongodb') as {
      MongoClient: new (uri: string) => MongoClientLike;
    };
    return new mongodb.MongoClient(uri);
  } catch {
    throw new Error(
      'The `mongodb` package is required only for this one-time migration.\n' +
        'Install it temporarily with: npm install mongodb --no-save\n' +
        'Then re-run: npm run migrate:approval-from-mongodb'
    );
  }
}

const toDate = (value: unknown, fallback = new Date()): Date => {
  if (value instanceof Date) {
    return value;
  }
  if (typeof value === 'string' || typeof value === 'number') {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }
  return fallback;
};

const toNullableDate = (value: unknown): Date | null => {
  if (value == null) {
    return null;
  }
  return toDate(value);
};

const toInt = (value: unknown, fallback = 0): number => {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const n = Number(value);
    return Number.isFinite(n) ? n : fallback;
  }
  return fallback;
};

const toNullableInt = (value: unknown): number | null => {
  if (value == null) {
    return null;
  }
  return toInt(value);
};

const mapChange = (
  doc: MongoDoc | null | undefined,
  requestId: number
): ApprovalRequestChangeRecord | null => {
  if (!doc) {
    return null;
  }
  return {
    id: toInt(doc.id, requestId),
    requestId,
    previousData: doc.previousData ?? null,
    proposedData: doc.proposedData ?? null,
    changedFields: doc.changedFields ?? null,
    storageStrategy: typeof doc.storageStrategy === 'string' ? doc.storageStrategy : 'hybrid',
  };
};

const mapStep = (doc: MongoDoc, requestId: number): ApprovalStepRecord => ({
  id: toInt(doc.id),
  requestId,
  level: toInt(doc.level, 1),
  sequence: toInt(doc.sequence, 1),
  approverType: (doc.approverType as ApproverType) || ApproverType.MENU_PERMISSION,
  approverRef: String(doc.approverRef ?? ''),
  assignedUserId: toNullableInt(doc.assignedUserId),
  actedByUserId: toNullableInt(doc.actedByUserId),
  status: (doc.status as ApprovalStepStatus) || ApprovalStepStatus.PENDING,
  dueAt: toNullableDate(doc.dueAt),
  actedAt: toNullableDate(doc.actedAt),
  comment: typeof doc.comment === 'string' ? doc.comment : null,
});

const mapRequest = (doc: MongoDoc): ApprovalRequestRecord => {
  const id = toInt(doc.id);
  const stepsRaw = Array.isArray(doc.steps) ? (doc.steps as MongoDoc[]) : [];
  const entityVersion =
    doc.entityVersion == null
      ? null
      : typeof doc.entityVersion === 'bigint'
        ? doc.entityVersion
        : BigInt(String(doc.entityVersion));

  return {
    id,
    requestNo: String(doc.requestNo ?? `REQ-${id}`),
    entityType: String(doc.entityType ?? ''),
    entityId: toNullableInt(doc.entityId),
    action: (doc.action as ApprovalAction) || ApprovalAction.CREATE,
    status: (doc.status as ApprovalRequestStatus) || ApprovalRequestStatus.PENDING,
    currentLevel: toInt(doc.currentLevel, 1),
    menuRoute: String(doc.menuRoute ?? ''),
    makerId: toInt(doc.makerId),
    makerComment: typeof doc.makerComment === 'string' ? doc.makerComment : null,
    entityVersion,
    appliedAt: toNullableDate(doc.appliedAt),
    cancelledAt: toNullableDate(doc.cancelledAt),
    createdAt: toDate(doc.createdAt),
    updatedAt: toDate(doc.updatedAt, toDate(doc.createdAt)),
    changes: mapChange(doc.changes as MongoDoc | null | undefined, id),
    steps: stepsRaw.map((step) => mapStep(step, id)),
  };
};

/**
 * Preserve chronological order: derive a TimeUUID from the Mongo createdAt.
 * When createdAt is missing, fall back to ObjectId timestamp or "now".
 */
const auditEventId = (doc: MongoDoc): string => {
  const createdAt = toNullableDate(doc.createdAt);
  if (createdAt) {
    return createTimeUuid(createdAt);
  }
  const oid = doc._id as { getTimestamp?: () => Date } | undefined;
  if (oid && typeof oid.getTimestamp === 'function') {
    return createTimeUuid(oid.getTimestamp());
  }
  return createTimeUuid();
};

async function migratePolicies(coll: MongoCollection, stats: { policies: number }): Promise<number> {
  const rows = await coll.find({}).toArray();
  let maxId = 0;

  for (const doc of rows) {
    const id = toInt(doc.id);
    maxId = Math.max(maxId, id);
    const now = new Date();
    await cassandraService.execute(
      `INSERT INTO ${CassandraTables.approvalPolicyByEntityAction} (
        entity_type, action, id, menu_route, requires_approval,
        auto_approve_if_maker_has_permission, approval_mode, levels,
        approver_type, approver_ref, is_active, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        String(doc.entityType ?? ''),
        String(doc.action ?? ''),
        id,
        String(doc.menuRoute ?? ''),
        doc.requiresApproval !== false,
        doc.autoApproveIfMakerHasPermission !== false,
        String(doc.approvalMode ?? ApprovalMode.SEQUENTIAL),
        toInt(doc.levels, 1),
        String(doc.approverType ?? ApproverType.MENU_PERMISSION),
        String(doc.approverRef ?? ''),
        doc.isActive !== false,
        toDate(doc.createdAt, now),
        toDate(doc.updatedAt, now),
      ]
    );
    stats.policies += 1;
  }

  return maxId;
}

async function migrateRequests(coll: MongoCollection, stats: { requests: number }): Promise<number> {
  const rows = await coll.find({}).toArray();
  let maxId = 0;

  for (const doc of rows) {
    const record = mapRequest(doc);
    maxId = Math.max(maxId, record.id);
    const statements = buildRequestWrite(record);
    await cassandraService.batch(statements);
    stats.requests += 1;
  }

  return maxId;
}

async function migrateAuditLogs(
  coll: MongoCollection,
  stats: { auditLogs: number }
): Promise<void> {
  const rows = await coll.find({}).toArray();

  for (const doc of rows) {
    const requestId = toInt(doc.requestId);
    const eventId = auditEventId(doc);
    const createdAt = toDate(doc.createdAt);
    const metadata =
      doc.metadata == null
        ? null
        : typeof doc.metadata === 'string'
          ? doc.metadata
          : JSON.stringify(doc.metadata);

    await cassandraService.execute(
      `INSERT INTO ${CassandraTables.approvalAuditLogByRequest} (
        request_id, event_id, event_type, actor_id, from_status, to_status, metadata, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        requestId,
        eventId,
        String(doc.eventType ?? ''),
        toNullableInt(doc.actorId),
        typeof doc.fromStatus === 'string' ? doc.fromStatus : null,
        typeof doc.toStatus === 'string' ? doc.toStatus : null,
        metadata,
        createdAt,
      ]
    );
    stats.auditLogs += 1;
  }
}

async function migrateCounters(
  coll: MongoCollection,
  stats: { counters: number },
  floorByName: Record<string, number>
): Promise<void> {
  const rows = await coll.find({}).toArray();
  const targets = new Map<string, number>();

  for (const [name, floor] of Object.entries(floorByName)) {
    if (floor > 0) {
      targets.set(name, floor);
    }
  }

  for (const doc of rows) {
    const name = String(doc.name ?? '');
    if (!name) {
      continue;
    }
    const value = toInt(doc.value);
    targets.set(name, Math.max(targets.get(name) ?? 0, value));
  }

  for (const [name, value] of targets) {
    await ensureSequenceAtLeast(name, value);
    stats.counters += 1;
  }
}

async function main(): Promise<void> {
  // eslint-disable-next-line no-console
  console.log('Starting approval engine migration (MongoDB -> Cassandra)...\n');

  const mongo = createMongoClient(MONGO_URI);

  await mongo.connect();
  // eslint-disable-next-line no-console
  console.log(`Connected to MongoDB: ${MONGO_URI} / ${MONGO_DB_NAME}`);

  await cassandraService.connect();
  // eslint-disable-next-line no-console
  console.log('Connected to Cassandra\n');

  const db = mongo.db(MONGO_DB_NAME);
  const stats = { policies: 0, requests: 0, auditLogs: 0, counters: 0 };

  try {
    const maxPolicyId = await migratePolicies(db.collection(COLLECTIONS.approvalPolicies), stats);
    // eslint-disable-next-line no-console
    console.log(`  Policies migrated: ${stats.policies}`);

    const maxRequestId = await migrateRequests(db.collection(COLLECTIONS.approvalRequests), stats);
    // eslint-disable-next-line no-console
    console.log(`  Requests migrated: ${stats.requests}`);

    await migrateAuditLogs(db.collection(COLLECTIONS.auditLogs), stats);
    // eslint-disable-next-line no-console
    console.log(`  Audit logs migrated: ${stats.auditLogs}`);

    await migrateCounters(db.collection(COLLECTIONS.counters), stats, {
      approval_policy_id: maxPolicyId,
      approval_request_id: maxRequestId,
    });
    // eslint-disable-next-line no-console
    console.log(`  Sequences updated: ${stats.counters}`);

    // eslint-disable-next-line no-console
    console.log('\nMigration complete.');
    // eslint-disable-next-line no-console
    console.log('Next steps:');
    // eslint-disable-next-line no-console
    console.log('  1. Confirm SQLITE_PATH points at the SQLite database');
    // eslint-disable-next-line no-console
    console.log('  2. Run npm run verify:approval-flow');
    // eslint-disable-next-line no-console
    console.log('  3. Decommission the MongoDB instance after validation');
  } finally {
    await cassandraService.disconnect().catch(() => undefined);
    await mongo.close().catch(() => undefined);
  }
}

main().catch((error) => {
  // eslint-disable-next-line no-console
  console.error('MongoDB -> Cassandra migration failed:', error);
  process.exitCode = 1;
});
