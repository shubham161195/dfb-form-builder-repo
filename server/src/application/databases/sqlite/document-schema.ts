/**
 * SQLite tables that replace the former Cassandra query-first document store.
 * JSON/UDT payloads are stored as TEXT; timestamps are ISO strings.
 */
export const SQLITE_DOCUMENT_SCHEMA = `
PRAGMA foreign_keys = OFF;

CREATE TABLE IF NOT EXISTS approval_request_by_id (
  id INTEGER PRIMARY KEY,
  request_no TEXT,
  entity_type TEXT,
  entity_id INTEGER,
  action TEXT,
  status TEXT,
  current_level INTEGER,
  menu_route TEXT,
  maker_id INTEGER,
  maker_comment TEXT,
  entity_version TEXT,
  email TEXT,
  applied_at TEXT,
  cancelled_at TEXT,
  created_at TEXT,
  updated_at TEXT,
  changes TEXT,
  steps TEXT
);

CREATE TABLE IF NOT EXISTS approval_request_by_entity (
  entity_type TEXT NOT NULL,
  entity_id INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  id INTEGER NOT NULL,
  request_no TEXT,
  action TEXT,
  status TEXT,
  current_level INTEGER,
  menu_route TEXT,
  maker_id INTEGER,
  maker_comment TEXT,
  entity_version TEXT,
  email TEXT,
  applied_at TEXT,
  cancelled_at TEXT,
  updated_at TEXT,
  changes TEXT,
  steps TEXT,
  PRIMARY KEY (entity_type, entity_id, created_at, id)
);

CREATE TABLE IF NOT EXISTS approval_request_by_type (
  entity_type TEXT NOT NULL,
  created_at TEXT NOT NULL,
  id INTEGER NOT NULL,
  request_no TEXT,
  entity_id INTEGER,
  action TEXT,
  status TEXT,
  current_level INTEGER,
  menu_route TEXT,
  maker_id INTEGER,
  maker_comment TEXT,
  entity_version TEXT,
  email TEXT,
  applied_at TEXT,
  cancelled_at TEXT,
  updated_at TEXT,
  changes TEXT,
  steps TEXT,
  PRIMARY KEY (entity_type, created_at, id)
);

CREATE TABLE IF NOT EXISTS approval_request_feed (
  bucket TEXT NOT NULL,
  created_at TEXT NOT NULL,
  id INTEGER NOT NULL,
  request_no TEXT,
  entity_type TEXT,
  entity_id INTEGER,
  action TEXT,
  status TEXT,
  current_level INTEGER,
  menu_route TEXT,
  maker_id INTEGER,
  maker_comment TEXT,
  entity_version TEXT,
  email TEXT,
  applied_at TEXT,
  cancelled_at TEXT,
  updated_at TEXT,
  changes TEXT,
  steps TEXT,
  PRIMARY KEY (bucket, created_at, id)
);

CREATE TABLE IF NOT EXISTS approval_policy_by_entity_action (
  entity_type TEXT NOT NULL,
  action TEXT NOT NULL,
  id INTEGER,
  menu_route TEXT,
  requires_approval INTEGER,
  auto_approve_if_maker_has_permission INTEGER,
  approval_mode TEXT,
  levels INTEGER,
  approver_type TEXT,
  approver_ref TEXT,
  is_active INTEGER,
  created_at TEXT,
  updated_at TEXT,
  PRIMARY KEY (entity_type, action)
);

CREATE TABLE IF NOT EXISTS approval_audit_log_by_request (
  request_id INTEGER NOT NULL,
  event_id TEXT NOT NULL,
  event_type TEXT,
  actor_id INTEGER,
  from_status TEXT,
  to_status TEXT,
  metadata TEXT,
  created_at TEXT,
  PRIMARY KEY (request_id, event_id)
);

CREATE TABLE IF NOT EXISTS id_sequences (
  name TEXT PRIMARY KEY,
  next_value INTEGER
);

CREATE TABLE IF NOT EXISTS activity_log_by_day (
  day_bucket TEXT NOT NULL,
  event_id TEXT NOT NULL,
  action TEXT,
  module TEXT,
  entity_type TEXT,
  entity_id INTEGER,
  actor_id INTEGER,
  message TEXT,
  data TEXT,
  level TEXT,
  created_at TEXT,
  PRIMARY KEY (day_bucket, event_id)
);

CREATE TABLE IF NOT EXISTS dynamic_input_type_by_id (
  id TEXT PRIMARY KEY,
  code TEXT,
  label TEXT,
  description TEXT,
  icon TEXT,
  supported_attributes TEXT,
  active INTEGER,
  created_at TEXT,
  updated_at TEXT,
  document TEXT
);

CREATE TABLE IF NOT EXISTS dynamic_input_type_by_code (
  code TEXT PRIMARY KEY,
  id TEXT
);

CREATE TABLE IF NOT EXISTS dynamic_input_type_by_active (
  active INTEGER NOT NULL,
  id TEXT NOT NULL,
  updated_at TEXT,
  document TEXT,
  PRIMARY KEY (active, id)
);

CREATE TABLE IF NOT EXISTS dynamic_validation_by_id (
  id TEXT PRIMARY KEY,
  code TEXT,
  label TEXT,
  data_type TEXT,
  config_schema TEXT,
  message TEXT,
  active INTEGER,
  created_at TEXT,
  updated_at TEXT,
  document TEXT
);

CREATE TABLE IF NOT EXISTS dynamic_validation_by_code (
  code TEXT PRIMARY KEY,
  id TEXT
);

CREATE TABLE IF NOT EXISTS dynamic_validation_by_active (
  active INTEGER NOT NULL,
  id TEXT NOT NULL,
  updated_at TEXT,
  document TEXT,
  PRIMARY KEY (active, id)
);

CREATE TABLE IF NOT EXISTS dynamic_js_event_by_id (
  id TEXT PRIMARY KEY,
  code TEXT,
  label TEXT,
  description TEXT,
  event_name TEXT,
  applicable_input_types TEXT,
  active INTEGER,
  created_at TEXT,
  updated_at TEXT,
  document TEXT
);

CREATE TABLE IF NOT EXISTS dynamic_js_event_by_code (
  code TEXT PRIMARY KEY,
  id TEXT
);

CREATE TABLE IF NOT EXISTS dynamic_js_event_by_active (
  active INTEGER NOT NULL,
  id TEXT NOT NULL,
  updated_at TEXT,
  document TEXT,
  PRIMARY KEY (active, id)
);

CREATE TABLE IF NOT EXISTS dynamic_form_by_id (
  id TEXT PRIMARY KEY,
  status TEXT,
  updated_at TEXT,
  document TEXT
);

CREATE TABLE IF NOT EXISTS dynamic_form_by_status (
  status TEXT NOT NULL,
  id TEXT NOT NULL,
  updated_at TEXT,
  document TEXT,
  PRIMARY KEY (status, id)
);

CREATE TABLE IF NOT EXISTS dynamic_form_version_by_form (
  form_id TEXT NOT NULL,
  version INTEGER NOT NULL,
  published_at TEXT,
  document TEXT,
  PRIMARY KEY (form_id, version)
);

CREATE TABLE IF NOT EXISTS dynamic_submission_by_id (
  id TEXT PRIMARY KEY,
  form_id TEXT,
  form_version INTEGER,
  data TEXT,
  submitted_by TEXT,
  submitted_at TEXT
);

CREATE TABLE IF NOT EXISTS dynamic_submission_by_form (
  form_id TEXT NOT NULL,
  submitted_at TEXT NOT NULL,
  id TEXT NOT NULL,
  form_version INTEGER,
  data TEXT,
  submitted_by TEXT,
  PRIMARY KEY (form_id, submitted_at, id)
);

CREATE TABLE IF NOT EXISTS dynamic_audit_log_by_entity (
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  event_id TEXT NOT NULL,
  action TEXT,
  old_value TEXT,
  new_value TEXT,
  user_id TEXT,
  created_at TEXT,
  PRIMARY KEY (entity_type, entity_id, event_id)
);
`;

export const SQLITE_DOCUMENT_TABLES = [
  'approval_request_by_id',
  'approval_request_by_entity',
  'approval_request_by_type',
  'approval_request_feed',
  'approval_policy_by_entity_action',
  'approval_audit_log_by_request',
  'id_sequences',
  'activity_log_by_day',
  'dynamic_input_type_by_id',
  'dynamic_input_type_by_code',
  'dynamic_input_type_by_active',
  'dynamic_validation_by_id',
  'dynamic_validation_by_code',
  'dynamic_validation_by_active',
  'dynamic_js_event_by_id',
  'dynamic_js_event_by_code',
  'dynamic_js_event_by_active',
  'dynamic_form_by_id',
  'dynamic_form_by_status',
  'dynamic_form_version_by_form',
  'dynamic_submission_by_id',
  'dynamic_submission_by_form',
  'dynamic_audit_log_by_entity',
] as const;
