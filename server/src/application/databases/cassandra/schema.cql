-- =============================================================================
-- Apache Cassandra schema for the approval (maker-checker) engine.
--
-- This replaces the previous MongoDB collections. The model is QUERY-FIRST and
-- denormalized: one logical approval request is written to several tables, each
-- shaped for a single access pattern (Cassandra cannot do ad-hoc filters or
-- joins). Writes fan out in a logged batch; state transitions update every copy.
--
-- Keyspace name (`node_app`) and replication_factor (`1`) below are DEFAULTS.
-- `npm run cassandra:init` substitutes CASSANDRA_KEYSPACE / CASSANDRA_REPLICATION_FACTOR
-- from the environment before executing. For manual cqlsh use, edit as needed.
--
-- Use NetworkTopologyStrategy in production, e.g.:
--   { 'class': 'NetworkTopologyStrategy', 'datacenter1': 3 }
-- =============================================================================

CREATE KEYSPACE IF NOT EXISTS node_app
  WITH replication = { 'class': 'SimpleStrategy', 'replication_factor': 1 };

-- -----------------------------------------------------------------------------
-- User-defined types — embedded sub-documents (were Mongoose sub-schemas).
-- Arbitrary JSON payloads (previous/proposed data) are stored as text and
-- (de)serialized in the repository, since Cassandra has no dynamic document type.
-- -----------------------------------------------------------------------------
CREATE TYPE IF NOT EXISTS node_app.approval_change (
  id                int,
  previous_data     text,
  proposed_data     text,
  changed_fields    text,
  storage_strategy  text
);

CREATE TYPE IF NOT EXISTS node_app.approval_step (
  id                int,
  level             int,
  sequence          int,
  approver_type     text,
  approver_ref      text,
  assigned_user_id  int,
  acted_by_user_id  int,
  status            text,
  due_at            timestamp,
  acted_at          timestamp,
  comment           text
);

-- -----------------------------------------------------------------------------
-- approval_request_by_id — canonical row, looked up by numeric id.
--   Serves: findById, lockById, and the read-before-write for state updates.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS node_app.approval_request_by_id (
  id                int,
  request_no        text,
  entity_type       text,
  entity_id         int,
  action            text,
  status            text,
  current_level     int,
  menu_route        text,
  maker_id          int,
  maker_comment     text,
  entity_version    text,
  email             text,
  applied_at        timestamp,
  cancelled_at      timestamp,
  created_at        timestamp,
  updated_at        timestamp,
  changes           frozen<approval_change>,
  steps             list<frozen<approval_step>>,
  PRIMARY KEY (id)
);

-- -----------------------------------------------------------------------------
-- approval_request_by_entity — requests for a concrete (entity_type, entity_id).
--   Serves: findPendingConflict, findPendingByEntityIds, findLatestByEntityIds.
--   Ordered newest-first; status/action filtered application-side.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS node_app.approval_request_by_entity (
  entity_type       text,
  entity_id         int,
  created_at        timestamp,
  id                int,
  request_no        text,
  action            text,
  status            text,
  current_level     int,
  menu_route        text,
  maker_id          int,
  maker_comment     text,
  entity_version    text,
  email             text,
  applied_at        timestamp,
  cancelled_at      timestamp,
  updated_at        timestamp,
  changes           frozen<approval_change>,
  steps             list<frozen<approval_step>>,
  PRIMARY KEY ((entity_type, entity_id), created_at, id)
) WITH CLUSTERING ORDER BY (created_at DESC, id DESC);

-- -----------------------------------------------------------------------------
-- approval_request_by_type — all requests for an entity_type, newest-first.
--   Serves: findPendingCreates (entity_id NULL + action=CREATE + status=PENDING)
--           and findPendingCreateByEmail (email match), filtered application-side.
--   NOTE: partition grows with total requests per entity_type. Acceptable for a
--   governance workload; see migration report for year-bucketing at high volume.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS node_app.approval_request_by_type (
  entity_type       text,
  created_at        timestamp,
  id                int,
  request_no        text,
  entity_id         int,
  action            text,
  status            text,
  current_level     int,
  menu_route        text,
  maker_id          int,
  maker_comment     text,
  entity_version    text,
  email             text,
  applied_at        timestamp,
  cancelled_at      timestamp,
  updated_at        timestamp,
  changes           frozen<approval_change>,
  steps             list<frozen<approval_step>>,
  PRIMARY KEY ((entity_type), created_at, id)
) WITH CLUSTERING ORDER BY (created_at DESC, id DESC);

-- -----------------------------------------------------------------------------
-- approval_request_feed — global feed for the paginated list() endpoint.
--   Single logical bucket ('all'); newest-first. status/makerId/menuRoute
--   filters and offset pagination + total count are applied application-side
--   to preserve the exact previous API contract.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS node_app.approval_request_feed (
  bucket            text,
  created_at        timestamp,
  id                int,
  request_no        text,
  entity_type       text,
  entity_id         int,
  action            text,
  status            text,
  current_level     int,
  menu_route        text,
  maker_id          int,
  maker_comment     text,
  entity_version    text,
  email             text,
  applied_at        timestamp,
  cancelled_at      timestamp,
  updated_at        timestamp,
  changes           frozen<approval_change>,
  steps             list<frozen<approval_step>>,
  PRIMARY KEY ((bucket), created_at, id)
) WITH CLUSTERING ORDER BY (created_at DESC, id DESC);

-- -----------------------------------------------------------------------------
-- approval_policy_by_entity_action — one policy per (entity_type, action).
--   The composite partition key enforces the previous Mongo unique index on
--   (entityType, action). Serves findByEntityAndAction + upsertPolicy.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS node_app.approval_policy_by_entity_action (
  entity_type                          text,
  action                               text,
  id                                   int,
  menu_route                           text,
  requires_approval                    boolean,
  auto_approve_if_maker_has_permission boolean,
  approval_mode                        text,
  levels                               int,
  approver_type                        text,
  approver_ref                         text,
  is_active                            boolean,
  created_at                           timestamp,
  updated_at                           timestamp,
  PRIMARY KEY ((entity_type, action))
);

-- -----------------------------------------------------------------------------
-- approval_audit_log_by_request — event-sourced history per request.
--   event_id is a TimeUUID (replaces the Mongo ObjectId _id): it is both the
--   record identity and the time-ordered clustering key.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS node_app.approval_audit_log_by_request (
  request_id        int,
  event_id          timeuuid,
  event_type        text,
  actor_id          int,
  from_status       text,
  to_status         text,
  metadata          text,
  created_at        timestamp,
  PRIMARY KEY ((request_id), event_id)
) WITH CLUSTERING ORDER BY (event_id ASC);

-- -----------------------------------------------------------------------------
-- id_sequences — monotonic integer sequences (replaces Mongo `counters`).
--   Incremented atomically via a lightweight-transaction (LWT / Paxos) CAS loop
--   in the application, since Cassandra has no auto-increment and counter
--   columns cannot return the post-increment value atomically.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS node_app.id_sequences (
  name              text,
  next_value        bigint,
  PRIMARY KEY (name)
);

-- -----------------------------------------------------------------------------
-- activity_log_by_day — application activity feed, partition per UTC day.
--   Written by logActivity() (pino info/warn/error + Cassandra dual-write).
--   event_id is a TimeUUID identity + newest-first clustering key. `data`
--   holds optional JSON details; `message` is a human-readable string.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS node_app.activity_log_by_day (
  day_bucket        text,
  event_id          timeuuid,
  action            text,
  module            text,
  entity_type       text,
  entity_id         int,
  actor_id          int,
  message           text,
  data              text,
  level             text,
  created_at        timestamp,
  PRIMARY KEY ((day_bucket), event_id)
) WITH CLUSTERING ORDER BY (event_id DESC);

-- Dynamic form builder. Each table serves a known access pattern; JSON text
-- columns preserve extensible form field attributes without dynamic schemas.
CREATE TABLE IF NOT EXISTS node_app.dynamic_input_type_by_id (
  id text PRIMARY KEY,
  code text,
  label text,
  description text,
  icon text,
  supported_attributes text,
  active boolean,
  created_at timestamp,
  updated_at timestamp,
  document text
);

CREATE TABLE IF NOT EXISTS node_app.dynamic_input_type_by_code (
  code text PRIMARY KEY,
  id text
);

CREATE TABLE IF NOT EXISTS node_app.dynamic_input_type_by_active (
  active boolean,
  id text,
  updated_at timestamp,
  document text,
  PRIMARY KEY ((active), id)
);

CREATE TABLE IF NOT EXISTS node_app.dynamic_validation_by_id (
  id text PRIMARY KEY,
  code text,
  label text,
  data_type text,
  config_schema text,
  message text,
  active boolean,
  created_at timestamp,
  updated_at timestamp,
  document text
);

CREATE TABLE IF NOT EXISTS node_app.dynamic_validation_by_code (
  code text PRIMARY KEY,
  id text
);

CREATE TABLE IF NOT EXISTS node_app.dynamic_validation_by_active (
  active boolean,
  id text,
  updated_at timestamp,
  document text,
  PRIMARY KEY ((active), id)
);

CREATE TABLE IF NOT EXISTS node_app.dynamic_js_event_by_id (
  id text PRIMARY KEY,
  code text,
  label text,
  description text,
  event_name text,
  applicable_input_types text,
  active boolean,
  created_at timestamp,
  updated_at timestamp,
  document text
);

CREATE TABLE IF NOT EXISTS node_app.dynamic_js_event_by_code (
  code text PRIMARY KEY,
  id text
);

CREATE TABLE IF NOT EXISTS node_app.dynamic_js_event_by_active (
  active boolean,
  id text,
  updated_at timestamp,
  document text,
  PRIMARY KEY ((active), id)
);

CREATE TABLE IF NOT EXISTS node_app.dynamic_form_by_id (
  id text PRIMARY KEY,
  status text,
  updated_at timestamp,
  document text
);

CREATE TABLE IF NOT EXISTS node_app.dynamic_form_by_status (
  status text,
  id text,
  updated_at timestamp,
  document text,
  PRIMARY KEY ((status), id)
);

CREATE TABLE IF NOT EXISTS node_app.dynamic_form_version_by_form (
  form_id text,
  version int,
  published_at timestamp,
  document text,
  PRIMARY KEY ((form_id), version)
) WITH CLUSTERING ORDER BY (version DESC);

CREATE TABLE IF NOT EXISTS node_app.dynamic_submission_by_id (
  id text PRIMARY KEY,
  form_id text,
  form_version int,
  data text,
  submitted_by text,
  submitted_at timestamp
);

CREATE TABLE IF NOT EXISTS node_app.dynamic_submission_by_form (
  form_id text,
  submitted_at timestamp,
  id text,
  form_version int,
  data text,
  submitted_by text,
  PRIMARY KEY ((form_id), submitted_at, id)
) WITH CLUSTERING ORDER BY (submitted_at DESC, id DESC);

CREATE TABLE IF NOT EXISTS node_app.dynamic_audit_log_by_entity (
  entity_type text,
  entity_id text,
  event_id timeuuid,
  action text,
  old_value text,
  new_value text,
  user_id text,
  created_at timestamp,
  PRIMARY KEY ((entity_type, entity_id), event_id)
) WITH CLUSTERING ORDER BY (event_id DESC);
