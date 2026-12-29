-- CreateEnum
CREATE TYPE "approval_action_enum" AS ENUM ('create', 'update', 'delete');
CREATE TYPE "approval_request_status_enum" AS ENUM ('draft', 'pending', 'approved', 'rejected', 'returned', 'cancelled');
CREATE TYPE "approval_step_status_enum" AS ENUM ('pending', 'approved', 'rejected', 'returned', 'skipped', 'delegated');
CREATE TYPE "approval_mode_enum" AS ENUM ('sequential', 'parallel');
CREATE TYPE "approver_type_enum" AS ENUM ('role', 'user', 'menu_permission');

-- CreateTable
CREATE TABLE "approval_policies" (
    "id" SERIAL NOT NULL,
    "entity_type" VARCHAR(100) NOT NULL,
    "menu_route" VARCHAR(255) NOT NULL,
    "action" "approval_action_enum" NOT NULL,
    "requires_approval" BOOLEAN NOT NULL DEFAULT true,
    "auto_approve_if_maker_has_permission" BOOLEAN NOT NULL DEFAULT true,
    "approval_mode" "approval_mode_enum" NOT NULL DEFAULT 'sequential',
    "levels" INTEGER NOT NULL DEFAULT 1,
    "approver_type" "approver_type_enum" NOT NULL DEFAULT 'menu_permission',
    "approver_ref" VARCHAR(255) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "approval_policies_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "approval_requests" (
    "id" SERIAL NOT NULL,
    "request_no" VARCHAR(50) NOT NULL,
    "entity_type" VARCHAR(100) NOT NULL,
    "entity_id" INTEGER,
    "action" "approval_action_enum" NOT NULL,
    "status" "approval_request_status_enum" NOT NULL DEFAULT 'pending',
    "current_level" INTEGER NOT NULL DEFAULT 1,
    "menu_route" VARCHAR(255) NOT NULL,
    "maker_id" INTEGER NOT NULL,
    "maker_comment" VARCHAR(1000),
    "entity_version" BIGINT,
    "applied_at" TIMESTAMP(3),
    "cancelled_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "approval_requests_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "approval_request_changes" (
    "id" SERIAL NOT NULL,
    "request_id" INTEGER NOT NULL,
    "previous_data" JSONB,
    "proposed_data" JSONB NOT NULL,
    "changed_fields" JSONB,
    "storage_strategy" VARCHAR(50) NOT NULL DEFAULT 'hybrid',

    CONSTRAINT "approval_request_changes_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "approval_steps" (
    "id" SERIAL NOT NULL,
    "request_id" INTEGER NOT NULL,
    "level" INTEGER NOT NULL,
    "sequence" INTEGER NOT NULL DEFAULT 1,
    "approver_type" "approver_type_enum" NOT NULL,
    "approver_ref" VARCHAR(255) NOT NULL,
    "assigned_user_id" INTEGER,
    "acted_by_user_id" INTEGER,
    "status" "approval_step_status_enum" NOT NULL DEFAULT 'pending',
    "due_at" TIMESTAMP(3),
    "acted_at" TIMESTAMP(3),
    "comment" VARCHAR(1000),

    CONSTRAINT "approval_steps_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "approval_audit_logs" (
    "id" SERIAL NOT NULL,
    "request_id" INTEGER NOT NULL,
    "event_type" VARCHAR(100) NOT NULL,
    "actor_id" INTEGER,
    "from_status" VARCHAR(50),
    "to_status" VARCHAR(50),
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "approval_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "approval_policies_entity_type_action_key" ON "approval_policies"("entity_type", "action");
CREATE UNIQUE INDEX "approval_requests_request_no_key" ON "approval_requests"("request_no");
CREATE INDEX "approval_requests_entity_type_entity_id_idx" ON "approval_requests"("entity_type", "entity_id");
CREATE INDEX "approval_requests_status_menu_route_idx" ON "approval_requests"("status", "menu_route");
CREATE INDEX "approval_requests_maker_id_idx" ON "approval_requests"("maker_id");
CREATE UNIQUE INDEX "approval_request_changes_request_id_key" ON "approval_request_changes"("request_id");
CREATE INDEX "approval_steps_request_id_level_status_idx" ON "approval_steps"("request_id", "level", "status");
CREATE INDEX "approval_audit_logs_request_id_created_at_idx" ON "approval_audit_logs"("request_id", "created_at");

-- AddForeignKey
ALTER TABLE "approval_requests" ADD CONSTRAINT "approval_requests_maker_id_fkey" FOREIGN KEY ("maker_id") REFERENCES "user_master"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "approval_request_changes" ADD CONSTRAINT "approval_request_changes_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "approval_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "approval_steps" ADD CONSTRAINT "approval_steps_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "approval_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "approval_steps" ADD CONSTRAINT "approval_steps_assigned_user_id_fkey" FOREIGN KEY ("assigned_user_id") REFERENCES "user_master"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "approval_steps" ADD CONSTRAINT "approval_steps_acted_by_user_id_fkey" FOREIGN KEY ("acted_by_user_id") REFERENCES "user_master"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "approval_audit_logs" ADD CONSTRAINT "approval_audit_logs_request_id_fkey" FOREIGN KEY ("request_id") REFERENCES "approval_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "approval_audit_logs" ADD CONSTRAINT "approval_audit_logs_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "user_master"("id") ON DELETE SET NULL ON UPDATE CASCADE;
