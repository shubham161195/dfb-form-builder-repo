-- Move approval engine operational tables to MongoDB
-- Run data migration first:
--   npm run migrate:approval-to-mongodb
DROP TABLE IF EXISTS "approval_audit_logs";
DROP TABLE IF EXISTS "approval_steps";
DROP TABLE IF EXISTS "approval_request_changes";
DROP TABLE IF EXISTS "approval_requests";
DROP TABLE IF EXISTS "approval_policies";
