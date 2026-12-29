/**
 * SQLite table names for approvals, activity logs, and dynamic forms.
 * These used to be Cassandra tables. They now live in the same SQLite file as Prisma.
 */
export const CassandraTables = {
  // Approval requests — one canonical table + denormalized query tables.
  approvalRequestById: 'approval_request_by_id',
  approvalRequestByEntity: 'approval_request_by_entity',
  approvalRequestByType: 'approval_request_by_type',
  approvalRequestFeed: 'approval_request_feed',
  // Approval policies.
  approvalPolicyByEntityAction: 'approval_policy_by_entity_action',
  // Approval audit logs (event-sourced history).
  approvalAuditLogByRequest: 'approval_audit_log_by_request',
  // Application activity logs (dual-written with pino info/warn/error files).
  activityLogByDay: 'activity_log_by_day',
  inputTypeById: 'dynamic_input_type_by_id',
  inputTypeByCode: 'dynamic_input_type_by_code',
  inputTypeByActive: 'dynamic_input_type_by_active',
  validationById: 'dynamic_validation_by_id',
  validationByCode: 'dynamic_validation_by_code',
  validationByActive: 'dynamic_validation_by_active',
  jsEventById: 'dynamic_js_event_by_id',
  jsEventByCode: 'dynamic_js_event_by_code',
  jsEventByActive: 'dynamic_js_event_by_active',
  formById: 'dynamic_form_by_id',
  formByStatus: 'dynamic_form_by_status',
  formVersionByForm: 'dynamic_form_version_by_form',
  submissionById: 'dynamic_submission_by_id',
  submissionByForm: 'dynamic_submission_by_form',
  auditLogByEntity: 'dynamic_audit_log_by_entity',
  // Application-managed sequences (replaces the Mongo `counters` collection).
  idSequences: 'id_sequences',
} as const;

/**
 * User-defined types embedded inside approval-request rows. Mirrors the
 * previous MongoDB embedded sub-documents (`changes`, `steps`).
 */
export const CassandraUdts = {
  approvalChange: 'approval_change',
  approvalStep: 'approval_step',
} as const;

/** Bucket key for the global approval-request feed table (drives list()). */
export const APPROVAL_FEED_BUCKET = 'all';
