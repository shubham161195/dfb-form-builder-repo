-- SQLite baseline: ensures every table in the current Prisma schema exists.
-- Older migrations in this folder were authored for PostgreSQL.
-- Fresh SQLite databases: run `npm run prisma:migrate:deploy` (uses db push + this file for history).

-- CreateTable
CREATE TABLE IF NOT EXISTS "bos_stores" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "store_name" TEXT NOT NULL,
    "store_id" TEXT NOT NULL,
    "delivery_enabled" TEXT NOT NULL,
    "kiosk_enabled" TEXT NOT NULL,
    "staff_count" INTEGER NOT NULL,
    "local_vendor" TEXT NOT NULL,
    "stock_alert" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "record_approval_status" TEXT NOT NULL DEFAULT 'APPROVED',
    "pending_request_id" INTEGER,
    "deleted_at" INTEGER,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "bos_stores_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "bos_stores_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "branch_masters" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "branch_name" TEXT NOT NULL,
    "branch_code" TEXT NOT NULL,
    "address" TEXT,
    "contact_no" TEXT,
    "state_id" INTEGER,
    "district_id" INTEGER,
    "city_id" INTEGER,
    "pin" TEXT,
    "lat" DECIMAL,
    "long" DECIMAL,
    "ro_type_id" INTEGER,
    "ro_ownership_type_id" INTEGER,
    "menu_card_id" INTEGER,
    "account_name" TEXT,
    "account_number" TEXT,
    "ifsc" TEXT,
    "upi_id" TEXT,
    "parent_id" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "record_approval_status" TEXT NOT NULL DEFAULT 'APPROVED',
    "pending_request_id" INTEGER,
    "deleted_at" INTEGER,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "branch_masters_state_id_fkey" FOREIGN KEY ("state_id") REFERENCES "state_masters" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "branch_masters_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "district_masters" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "branch_masters_city_id_fkey" FOREIGN KEY ("city_id") REFERENCES "city_masters" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "branch_masters_ro_type_id_fkey" FOREIGN KEY ("ro_type_id") REFERENCES "ro_types" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "branch_masters_ro_ownership_type_id_fkey" FOREIGN KEY ("ro_ownership_type_id") REFERENCES "ro_ownership_types" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "branch_masters_menu_card_id_fkey" FOREIGN KEY ("menu_card_id") REFERENCES "menu_card_masters" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "branch_masters_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "branch_masters" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "branch_masters_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "branch_masters_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "branch_vendor_materials" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "branch_id" INTEGER NOT NULL,
    "vendor_material_id" INTEGER NOT NULL,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "branch_vendor_materials_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branch_masters" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "branch_vendor_materials_vendor_material_id_fkey" FOREIGN KEY ("vendor_material_id") REFERENCES "vendor_materials" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "branch_vendor_skus" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "branch_id" INTEGER NOT NULL,
    "vendor_sku_id" INTEGER NOT NULL,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "branch_vendor_skus_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branch_masters" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "branch_vendor_skus_vendor_sku_id_fkey" FOREIGN KEY ("vendor_sku_id") REFERENCES "vendor_skus" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "cafe_recipes" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "recipe_name" TEXT NOT NULL,
    "recipe_id" TEXT NOT NULL,
    "sku_name" TEXT NOT NULL,
    "details" TEXT NOT NULL,
    "preparation_steps" TEXT NOT NULL,
    "ingredient_name" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unit" TEXT NOT NULL,
    "compliance_certificate" TEXT NOT NULL,
    "version_no" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "record_approval_status" TEXT NOT NULL DEFAULT 'APPROVED',
    "pending_request_id" INTEGER,
    "deleted_at" INTEGER,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "cafe_recipes_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "cafe_recipes_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "central_vendors" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "vendor_name" TEXT NOT NULL,
    "vendor_id" TEXT NOT NULL,
    "contact_person" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "gst_number" TEXT NOT NULL,
    "bank_account" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "compliance_document" TEXT NOT NULL,
    "contract_reference" TEXT NOT NULL,
    "sku_mapping" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "record_approval_status" TEXT NOT NULL DEFAULT 'APPROVED',
    "pending_request_id" INTEGER,
    "deleted_at" INTEGER,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "central_vendors_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "central_vendors_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "city_masters" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "district_id" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "record_approval_status" TEXT NOT NULL DEFAULT 'APPROVED',
    "pending_request_id" INTEGER,
    "deleted_at" INTEGER,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "city_masters_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "district_masters" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "city_masters_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "city_masters_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "default_recipe_masters" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "record_approval_status" TEXT NOT NULL DEFAULT 'APPROVED',
    "pending_request_id" INTEGER,
    "deleted_at" INTEGER,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "default_recipe_masters_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "default_recipe_masters_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "demo_form_testings" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "multi_select" JSONB,
    "multi_images" JSONB,
    "menu_items" JSONB,
    "state_id" INTEGER,
    "district_id" INTEGER,
    "country_id" TEXT,
    "external_state_id" TEXT,
    "city_id" TEXT,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "record_approval_status" TEXT NOT NULL DEFAULT 'APPROVED',
    "pending_request_id" INTEGER,
    "deleted_at" INTEGER,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "demo_form_testings_state_id_fkey" FOREIGN KEY ("state_id") REFERENCES "state_masters" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "demo_form_testings_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "district_masters" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "demo_form_testings_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "demo_form_testings_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "district_masters" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "district_name" TEXT NOT NULL,
    "state_id" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "record_approval_status" TEXT NOT NULL DEFAULT 'APPROVED',
    "pending_request_id" INTEGER,
    "deleted_at" INTEGER,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "district_masters_state_id_fkey" FOREIGN KEY ("state_id") REFERENCES "state_masters" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "district_masters_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "district_masters_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "file_metadata" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "original_name" TEXT NOT NULL,
    "storage_key" TEXT NOT NULL,
    "bucket" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "url" TEXT NOT NULL,
    "etag" TEXT,
    "category" TEXT,
    "description" TEXT,
    "metadata" TEXT,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "file_metadata_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "file_metadata_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "hq_users" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "full_name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "role_name" TEXT NOT NULL,
    "region" TEXT NOT NULL,
    "store_name" TEXT NOT NULL,
    "audit_notes" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "record_approval_status" TEXT NOT NULL DEFAULT 'APPROVED',
    "pending_request_id" INTEGER,
    "deleted_at" INTEGER,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "hq_users_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "hq_users_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "image_libraries" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "image" TEXT,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "record_approval_status" TEXT NOT NULL DEFAULT 'APPROVED',
    "pending_request_id" INTEGER,
    "deleted_at" INTEGER,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "image_libraries_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "image_libraries_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "local_campaigns" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "offer_name" TEXT NOT NULL,
    "offer_type" TEXT NOT NULL,
    "store_name" TEXT NOT NULL,
    "start_date" TEXT NOT NULL,
    "end_date" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "record_approval_status" TEXT NOT NULL DEFAULT 'APPROVED',
    "pending_request_id" INTEGER,
    "deleted_at" INTEGER,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "local_campaigns_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "local_campaigns_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "login_history" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "user_id" INTEGER,
    "login_time" INTEGER NOT NULL,
    "status" TEXT NOT NULL,
    "login_device" TEXT,
    CONSTRAINT "login_history_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "loyalty_schemes" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "customer_name" TEXT NOT NULL,
    "tier_name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "loyalty_number" TEXT NOT NULL,
    "points_per_hundred" INTEGER NOT NULL,
    "spend_threshold" INTEGER NOT NULL,
    "offer_name" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "start_date" TEXT NOT NULL,
    "end_date" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "record_approval_status" TEXT NOT NULL DEFAULT 'APPROVED',
    "pending_request_id" INTEGER,
    "deleted_at" INTEGER,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "loyalty_schemes_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "loyalty_schemes_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "materials" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "image_id" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "record_approval_status" TEXT NOT NULL DEFAULT 'APPROVED',
    "pending_request_id" INTEGER,
    "deleted_at" INTEGER,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "materials_image_id_fkey" FOREIGN KEY ("image_id") REFERENCES "image_libraries" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "materials_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "materials_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "menu_card_masters" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "menu_card" JSONB,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "record_approval_status" TEXT NOT NULL DEFAULT 'APPROVED',
    "pending_request_id" INTEGER,
    "deleted_at" INTEGER,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "menu_card_masters_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "menu_card_masters_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "menus" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "route" TEXT NOT NULL,
    "parent_id" INTEGER,
    "icon" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "record_approval_status" TEXT NOT NULL DEFAULT 'APPROVED',
    "pending_request_id" INTEGER,
    "deleted_at" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "menus_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "menus" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "ops_reports" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "report_name" TEXT NOT NULL,
    "store_name" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "prepared_by" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "record_approval_status" TEXT NOT NULL DEFAULT 'APPROVED',
    "pending_request_id" INTEGER,
    "deleted_at" INTEGER,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "ops_reports_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "ops_reports_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "permissions" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "key" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "price_plans" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "sku_name" TEXT NOT NULL,
    "cluster_name" TEXT NOT NULL,
    "base_price" INTEGER NOT NULL,
    "channel" TEXT NOT NULL,
    "region" TEXT NOT NULL,
    "store_name" TEXT NOT NULL,
    "promo_price" INTEGER NOT NULL,
    "start_date" TEXT NOT NULL,
    "end_date" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "record_approval_status" TEXT NOT NULL DEFAULT 'APPROVED',
    "pending_request_id" INTEGER,
    "deleted_at" INTEGER,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "price_plans_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "price_plans_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "product_skus" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "sku_name" TEXT NOT NULL,
    "sku_id" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "details" TEXT NOT NULL,
    "start_date" TEXT NOT NULL,
    "end_date" TEXT NOT NULL,
    "size_variant" TEXT NOT NULL,
    "recipe_name" TEXT NOT NULL,
    "base_price" INTEGER NOT NULL,
    "store_availability" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "record_approval_status" TEXT NOT NULL DEFAULT 'APPROVED',
    "pending_request_id" INTEGER,
    "deleted_at" INTEGER,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "product_skus_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "product_skus_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "qa_comprehensive_field_coverage20261105s" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "state" INTEGER NOT NULL,
    "district" INTEGER NOT NULL,
    "city" INTEGER NOT NULL,
    "full_name" TEXT NOT NULL,
    "contact_method" TEXT NOT NULL,
    "file_upload" TEXT,
    "theme_color" TEXT,
    "start_date" TEXT,
    "appointment" TEXT,
    "email_address" TEXT,
    "internal_token" TEXT,
    "billing_month" TEXT,
    "age" INTEGER,
    "account_password" TEXT,
    "satisfaction" INTEGER,
    "search_term" TEXT,
    "telephone" TEXT,
    "preferred_time" TEXT,
    "website" TEXT,
    "reporting_week" TEXT,
    "interests" JSONB,
    "multi_select" JSONB,
    "multi_image" JSONB,
    "multi_file" JSONB,
    "table" JSONB,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "record_approval_status" TEXT NOT NULL DEFAULT 'APPROVED',
    "pending_request_id" INTEGER,
    "deleted_at" INTEGER,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "qa_comprehensive_field_coverage20261105s_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "qa_comprehensive_field_coverage20261105s_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "recipe_masters" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "version" TEXT NOT NULL,
    "recipe_name" TEXT NOT NULL,
    "recipe_preparation" TEXT,
    "sku_id" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "record_approval_status" TEXT NOT NULL DEFAULT 'APPROVED',
    "pending_request_id" INTEGER,
    "deleted_at" INTEGER,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "recipe_masters_sku_id_fkey" FOREIGN KEY ("sku_id") REFERENCES "sku_masters" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "recipe_masters_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "recipe_masters_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "ro_ownership_types" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "record_approval_status" TEXT NOT NULL DEFAULT 'APPROVED',
    "pending_request_id" INTEGER,
    "deleted_at" INTEGER,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "ro_ownership_types_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "ro_ownership_types_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "ro_types" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "record_approval_status" TEXT NOT NULL DEFAULT 'APPROVED',
    "pending_request_id" INTEGER,
    "deleted_at" INTEGER,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "ro_types_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "ro_types_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "role_menu_permissions" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "role_id" INTEGER NOT NULL,
    "menu_id" INTEGER NOT NULL,
    "can_view" BOOLEAN NOT NULL DEFAULT false,
    "can_add" BOOLEAN NOT NULL DEFAULT false,
    "can_edit" BOOLEAN NOT NULL DEFAULT false,
    "can_delete" BOOLEAN NOT NULL DEFAULT false,
    "can_export" BOOLEAN NOT NULL DEFAULT false,
    "can_status" BOOLEAN NOT NULL DEFAULT false,
    "can_approval" BOOLEAN NOT NULL DEFAULT false,
    "can_import" BOOLEAN NOT NULL DEFAULT false,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "role_menu_permissions_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "role_menu_permissions_menu_id_fkey" FOREIGN KEY ("menu_id") REFERENCES "menus" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "roles" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "status" BOOLEAN NOT NULL DEFAULT true,
    "record_approval_status" TEXT NOT NULL DEFAULT 'APPROVED',
    "pending_request_id" INTEGER,
    "deleted_at" INTEGER,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "roles_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "roles_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "sales_insights" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "report_name" TEXT NOT NULL,
    "store_name" TEXT NOT NULL,
    "product_name" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "sales_amount" INTEGER NOT NULL,
    "mailer_note" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "record_approval_status" TEXT NOT NULL DEFAULT 'APPROVED',
    "pending_request_id" INTEGER,
    "deleted_at" INTEGER,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "sales_insights_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "sales_insights_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "shift_masters" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "star_time" INTEGER NOT NULL,
    "end_time" INTEGER NOT NULL,
    "branch_id" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "record_approval_status" TEXT NOT NULL DEFAULT 'APPROVED',
    "pending_request_id" INTEGER,
    "deleted_at" INTEGER,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "shift_masters_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branch_masters" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "shift_masters_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "shift_masters_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "shift_rosters" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "staff_name" TEXT NOT NULL,
    "shift_day" TEXT NOT NULL,
    "shift_date" TEXT NOT NULL,
    "start_time" TEXT NOT NULL,
    "end_time" TEXT NOT NULL,
    "store_name" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "record_approval_status" TEXT NOT NULL DEFAULT 'APPROVED',
    "pending_request_id" INTEGER,
    "deleted_at" INTEGER,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "shift_rosters_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "shift_rosters_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "sku_masters" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "default_recipe_id" INTEGER,
    "description" TEXT,
    "image_id1" INTEGER,
    "image_id2" INTEGER,
    "image_id3" INTEGER,
    "sku_type" JSONB,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "record_approval_status" TEXT NOT NULL DEFAULT 'APPROVED',
    "pending_request_id" INTEGER,
    "deleted_at" INTEGER,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "sku_masters_default_recipe_id_fkey" FOREIGN KEY ("default_recipe_id") REFERENCES "default_recipe_masters" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "sku_masters_image_id1_fkey" FOREIGN KEY ("image_id1") REFERENCES "image_libraries" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "sku_masters_image_id2_fkey" FOREIGN KEY ("image_id2") REFERENCES "image_libraries" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "sku_masters_image_id3_fkey" FOREIGN KEY ("image_id3") REFERENCES "image_libraries" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "sku_masters_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "sku_masters_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "state_masters" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "state_name" TEXT NOT NULL,
    "state_code" TEXT NOT NULL,
    "gst_state_code" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "record_approval_status" TEXT NOT NULL DEFAULT 'APPROVED',
    "pending_request_id" INTEGER,
    "deleted_at" INTEGER,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "state_masters_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "state_masters_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "stock_orders" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "order_id" TEXT NOT NULL,
    "store_name" TEXT NOT NULL,
    "item_name" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "item_price" INTEGER NOT NULL,
    "order_status" TEXT NOT NULL,
    "payment_method" TEXT NOT NULL,
    "reorder_level" INTEGER NOT NULL,
    "expiry_date" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "record_approval_status" TEXT NOT NULL DEFAULT 'APPROVED',
    "pending_request_id" INTEGER,
    "deleted_at" INTEGER,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "stock_orders_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "stock_orders_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "store_clusters" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "cluster_name" TEXT NOT NULL,
    "cluster_id" TEXT NOT NULL,
    "store_name" TEXT NOT NULL,
    "pricing_group" TEXT NOT NULL,
    "menu_mapping" TEXT NOT NULL,
    "cluster_state" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "record_approval_status" TEXT NOT NULL DEFAULT 'APPROVED',
    "pending_request_id" INTEGER,
    "deleted_at" INTEGER,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "store_clusters_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "store_clusters_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "store_devices" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "device_type" TEXT NOT NULL,
    "device_id" TEXT NOT NULL,
    "serial_number" TEXT NOT NULL,
    "model_name" TEXT NOT NULL,
    "device_status" TEXT NOT NULL,
    "store_name" TEXT NOT NULL,
    "install_date" TEXT NOT NULL,
    "warranty_until" TEXT NOT NULL,
    "ownership" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "record_approval_status" TEXT NOT NULL DEFAULT 'APPROVED',
    "pending_request_id" INTEGER,
    "deleted_at" INTEGER,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "store_devices_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "store_devices_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "store_masters" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "store_type" TEXT NOT NULL,
    "store_id" TEXT NOT NULL,
    "store_name" TEXT NOT NULL,
    "store_owner_name" TEXT NOT NULL,
    "bl_code" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "time_zone" TEXT NOT NULL,
    "store_format" TEXT NOT NULL,
    "opening_time" TEXT NOT NULL,
    "closing_time" TEXT NOT NULL,
    "gst_number" TEXT NOT NULL,
    "fssai_number" TEXT NOT NULL,
    "fssai_document" TEXT NOT NULL,
    "compliance_documents" JSONB,
    "pincode" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "district" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "form_values" JSONB,
    "address" TEXT NOT NULL,
    "pricing_group" TEXT NOT NULL,
    "loyalty_eligibility" TEXT NOT NULL,
    "allowed_devices" JSONB,
    "central_supplier" TEXT NOT NULL,
    "local_inventory_list" TEXT NOT NULL,
    "deactivation_document" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "record_approval_status" TEXT NOT NULL DEFAULT 'APPROVED',
    "pending_request_id" INTEGER,
    "deleted_at" INTEGER,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "store_masters_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "store_masters_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "store_staff_accounts" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "staff_name" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "role_name" TEXT NOT NULL,
    "store_name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "record_approval_status" TEXT NOT NULL DEFAULT 'APPROVED',
    "pending_request_id" INTEGER,
    "deleted_at" INTEGER,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "store_staff_accounts_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "store_staff_accounts_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "user_branches" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "user_id" INTEGER NOT NULL,
    "branch_id" INTEGER NOT NULL,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "user_branches_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user_master" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "user_branches_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branch_masters" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "user_master" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "mobile" TEXT,
    "mobile_no2" TEXT,
    "remarks" TEXT,
    "photo_id" INTEGER,
    "password" TEXT NOT NULL,
    "role_id" INTEGER,
    "branch_id" INTEGER,
    "shift_id" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "record_approval_status" TEXT NOT NULL DEFAULT 'APPROVED',
    "pending_request_id" INTEGER,
    "deleted_at" INTEGER,
    "last_login" INTEGER,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "user_master_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "user_master_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branch_masters" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "user_master_photo_id_fkey" FOREIGN KEY ("photo_id") REFERENCES "file_metadata" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "user_master_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "user_master_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "user_master_shift_id_fkey" FOREIGN KEY ("shift_id") REFERENCES "shift_masters" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "user_shifts" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "user_id" INTEGER NOT NULL,
    "shift_id" INTEGER NOT NULL,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "user_shifts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user_master" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "user_shifts_shift_id_fkey" FOREIGN KEY ("shift_id") REFERENCES "shift_masters" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "vendor_masters" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "phone1" TEXT NOT NULL,
    "phone2" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "addess" TEXT NOT NULL,
    "Note" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "record_approval_status" TEXT NOT NULL DEFAULT 'APPROVED',
    "pending_request_id" INTEGER,
    "deleted_at" INTEGER,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "vendor_masters_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "vendor_masters_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "user_master" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "vendor_materials" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "vendor_id" INTEGER NOT NULL,
    "material_id" INTEGER NOT NULL,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "vendor_materials_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendor_masters" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "vendor_materials_material_id_fkey" FOREIGN KEY ("material_id") REFERENCES "materials" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "vendor_skus" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "vendor_id" INTEGER NOT NULL,
    "sku_id" INTEGER NOT NULL,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT 0,
    "updated_at" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "vendor_skus_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendor_masters" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "vendor_skus_sku_id_fkey" FOREIGN KEY ("sku_id") REFERENCES "sku_masters" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "bos_stores_status_idx" ON "bos_stores"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "bos_stores_deleted_at_idx" ON "bos_stores"("deleted_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "bos_stores_record_approval_status_idx" ON "bos_stores"("record_approval_status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "branch_masters_branch_code_idx" ON "branch_masters"("branch_code");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "branch_masters_status_idx" ON "branch_masters"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "branch_masters_parent_id_idx" ON "branch_masters"("parent_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "branch_masters_state_id_idx" ON "branch_masters"("state_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "branch_masters_district_id_idx" ON "branch_masters"("district_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "branch_masters_city_id_idx" ON "branch_masters"("city_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "branch_masters_ro_type_id_idx" ON "branch_masters"("ro_type_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "branch_masters_ro_ownership_type_id_idx" ON "branch_masters"("ro_ownership_type_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "branch_masters_menu_card_id_idx" ON "branch_masters"("menu_card_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "branch_masters_deleted_at_idx" ON "branch_masters"("deleted_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "branch_masters_record_approval_status_idx" ON "branch_masters"("record_approval_status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "branch_vendor_materials_branch_id_idx" ON "branch_vendor_materials"("branch_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "branch_vendor_materials_vendor_material_id_idx" ON "branch_vendor_materials"("vendor_material_id");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "branch_vendor_materials_branch_id_vendor_material_id_key" ON "branch_vendor_materials"("branch_id", "vendor_material_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "branch_vendor_skus_branch_id_idx" ON "branch_vendor_skus"("branch_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "branch_vendor_skus_vendor_sku_id_idx" ON "branch_vendor_skus"("vendor_sku_id");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "branch_vendor_skus_branch_id_vendor_sku_id_key" ON "branch_vendor_skus"("branch_id", "vendor_sku_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "cafe_recipes_status_idx" ON "cafe_recipes"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "cafe_recipes_deleted_at_idx" ON "cafe_recipes"("deleted_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "cafe_recipes_record_approval_status_idx" ON "cafe_recipes"("record_approval_status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "central_vendors_status_idx" ON "central_vendors"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "central_vendors_deleted_at_idx" ON "central_vendors"("deleted_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "central_vendors_record_approval_status_idx" ON "central_vendors"("record_approval_status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "city_masters_status_idx" ON "city_masters"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "city_masters_deleted_at_idx" ON "city_masters"("deleted_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "city_masters_record_approval_status_idx" ON "city_masters"("record_approval_status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "city_masters_district_id_idx" ON "city_masters"("district_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "default_recipe_masters_status_idx" ON "default_recipe_masters"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "default_recipe_masters_deleted_at_idx" ON "default_recipe_masters"("deleted_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "default_recipe_masters_record_approval_status_idx" ON "default_recipe_masters"("record_approval_status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "demo_form_testings_status_idx" ON "demo_form_testings"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "demo_form_testings_deleted_at_idx" ON "demo_form_testings"("deleted_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "demo_form_testings_record_approval_status_idx" ON "demo_form_testings"("record_approval_status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "demo_form_testings_state_id_idx" ON "demo_form_testings"("state_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "demo_form_testings_district_id_idx" ON "demo_form_testings"("district_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "district_masters_status_idx" ON "district_masters"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "district_masters_deleted_at_idx" ON "district_masters"("deleted_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "district_masters_record_approval_status_idx" ON "district_masters"("record_approval_status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "district_masters_state_id_idx" ON "district_masters"("state_id");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "file_metadata_storage_key_key" ON "file_metadata"("storage_key");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "file_metadata_bucket_idx" ON "file_metadata"("bucket");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "file_metadata_status_idx" ON "file_metadata"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "file_metadata_created_by_idx" ON "file_metadata"("created_by");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "hq_users_status_idx" ON "hq_users"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "hq_users_deleted_at_idx" ON "hq_users"("deleted_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "hq_users_record_approval_status_idx" ON "hq_users"("record_approval_status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "image_libraries_status_idx" ON "image_libraries"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "image_libraries_deleted_at_idx" ON "image_libraries"("deleted_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "image_libraries_record_approval_status_idx" ON "image_libraries"("record_approval_status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "local_campaigns_status_idx" ON "local_campaigns"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "local_campaigns_deleted_at_idx" ON "local_campaigns"("deleted_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "local_campaigns_record_approval_status_idx" ON "local_campaigns"("record_approval_status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "login_history_user_id_idx" ON "login_history"("user_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "login_history_login_time_idx" ON "login_history"("login_time");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "login_history_status_idx" ON "login_history"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "loyalty_schemes_status_idx" ON "loyalty_schemes"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "loyalty_schemes_deleted_at_idx" ON "loyalty_schemes"("deleted_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "loyalty_schemes_record_approval_status_idx" ON "loyalty_schemes"("record_approval_status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "materials_status_idx" ON "materials"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "materials_deleted_at_idx" ON "materials"("deleted_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "materials_record_approval_status_idx" ON "materials"("record_approval_status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "materials_image_id_idx" ON "materials"("image_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "menu_card_masters_status_idx" ON "menu_card_masters"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "menu_card_masters_deleted_at_idx" ON "menu_card_masters"("deleted_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "menu_card_masters_record_approval_status_idx" ON "menu_card_masters"("record_approval_status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "menus_parent_id_idx" ON "menus"("parent_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "menus_route_idx" ON "menus"("route");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "menus_is_active_idx" ON "menus"("is_active");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "menus_deleted_at_idx" ON "menus"("deleted_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "menus_record_approval_status_idx" ON "menus"("record_approval_status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ops_reports_status_idx" ON "ops_reports"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ops_reports_deleted_at_idx" ON "ops_reports"("deleted_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ops_reports_record_approval_status_idx" ON "ops_reports"("record_approval_status");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "permissions_key_key" ON "permissions"("key");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "permissions_key_idx" ON "permissions"("key");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "price_plans_status_idx" ON "price_plans"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "price_plans_deleted_at_idx" ON "price_plans"("deleted_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "price_plans_record_approval_status_idx" ON "price_plans"("record_approval_status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "product_skus_status_idx" ON "product_skus"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "product_skus_deleted_at_idx" ON "product_skus"("deleted_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "product_skus_record_approval_status_idx" ON "product_skus"("record_approval_status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "qa_comprehensive_field_coverage20261105s_status_idx" ON "qa_comprehensive_field_coverage20261105s"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "qa_comprehensive_field_coverage20261105s_deleted_at_idx" ON "qa_comprehensive_field_coverage20261105s"("deleted_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "qa_comprehensive_field_coverage20261105s_record_approval_status_idx" ON "qa_comprehensive_field_coverage20261105s"("record_approval_status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "recipe_masters_status_idx" ON "recipe_masters"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "recipe_masters_deleted_at_idx" ON "recipe_masters"("deleted_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "recipe_masters_record_approval_status_idx" ON "recipe_masters"("record_approval_status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "recipe_masters_sku_id_idx" ON "recipe_masters"("sku_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ro_ownership_types_status_idx" ON "ro_ownership_types"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ro_ownership_types_deleted_at_idx" ON "ro_ownership_types"("deleted_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ro_ownership_types_record_approval_status_idx" ON "ro_ownership_types"("record_approval_status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ro_types_status_idx" ON "ro_types"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ro_types_deleted_at_idx" ON "ro_types"("deleted_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ro_types_record_approval_status_idx" ON "ro_types"("record_approval_status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "role_menu_permissions_role_id_idx" ON "role_menu_permissions"("role_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "role_menu_permissions_menu_id_idx" ON "role_menu_permissions"("menu_id");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "role_menu_permissions_role_id_menu_id_key" ON "role_menu_permissions"("role_id", "menu_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "roles_name_idx" ON "roles"("name");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "roles_status_idx" ON "roles"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "roles_deleted_at_idx" ON "roles"("deleted_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "roles_record_approval_status_idx" ON "roles"("record_approval_status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "sales_insights_status_idx" ON "sales_insights"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "sales_insights_deleted_at_idx" ON "sales_insights"("deleted_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "sales_insights_record_approval_status_idx" ON "sales_insights"("record_approval_status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "shift_masters_status_idx" ON "shift_masters"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "shift_masters_deleted_at_idx" ON "shift_masters"("deleted_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "shift_masters_record_approval_status_idx" ON "shift_masters"("record_approval_status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "shift_masters_branch_id_idx" ON "shift_masters"("branch_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "shift_rosters_status_idx" ON "shift_rosters"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "shift_rosters_deleted_at_idx" ON "shift_rosters"("deleted_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "shift_rosters_record_approval_status_idx" ON "shift_rosters"("record_approval_status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "sku_masters_status_idx" ON "sku_masters"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "sku_masters_deleted_at_idx" ON "sku_masters"("deleted_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "sku_masters_record_approval_status_idx" ON "sku_masters"("record_approval_status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "sku_masters_default_recipe_id_idx" ON "sku_masters"("default_recipe_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "sku_masters_image_id1_idx" ON "sku_masters"("image_id1");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "sku_masters_image_id2_idx" ON "sku_masters"("image_id2");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "sku_masters_image_id3_idx" ON "sku_masters"("image_id3");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "state_masters_status_idx" ON "state_masters"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "state_masters_deleted_at_idx" ON "state_masters"("deleted_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "state_masters_record_approval_status_idx" ON "state_masters"("record_approval_status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "state_masters_state_code_idx" ON "state_masters"("state_code");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "state_masters_gst_state_code_idx" ON "state_masters"("gst_state_code");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "stock_orders_status_idx" ON "stock_orders"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "stock_orders_deleted_at_idx" ON "stock_orders"("deleted_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "stock_orders_record_approval_status_idx" ON "stock_orders"("record_approval_status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "store_clusters_status_idx" ON "store_clusters"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "store_clusters_deleted_at_idx" ON "store_clusters"("deleted_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "store_clusters_record_approval_status_idx" ON "store_clusters"("record_approval_status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "store_devices_status_idx" ON "store_devices"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "store_devices_deleted_at_idx" ON "store_devices"("deleted_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "store_devices_record_approval_status_idx" ON "store_devices"("record_approval_status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "store_masters_status_idx" ON "store_masters"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "store_masters_deleted_at_idx" ON "store_masters"("deleted_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "store_masters_record_approval_status_idx" ON "store_masters"("record_approval_status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "store_masters_bl_code_idx" ON "store_masters"("bl_code");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "store_masters_pincode_idx" ON "store_masters"("pincode");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "store_masters_store_id_idx" ON "store_masters"("store_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "store_staff_accounts_status_idx" ON "store_staff_accounts"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "store_staff_accounts_deleted_at_idx" ON "store_staff_accounts"("deleted_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "store_staff_accounts_record_approval_status_idx" ON "store_staff_accounts"("record_approval_status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "user_branches_user_id_idx" ON "user_branches"("user_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "user_branches_branch_id_idx" ON "user_branches"("branch_id");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "user_branches_user_id_branch_id_key" ON "user_branches"("user_id", "branch_id");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "user_master_email_key" ON "user_master"("email");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "user_master_email_idx" ON "user_master"("email");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "user_master_role_id_idx" ON "user_master"("role_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "user_master_branch_id_idx" ON "user_master"("branch_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "user_master_status_idx" ON "user_master"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "user_master_deleted_at_idx" ON "user_master"("deleted_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "user_master_record_approval_status_idx" ON "user_master"("record_approval_status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "user_master_photo_id_idx" ON "user_master"("photo_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "user_master_shift_id_idx" ON "user_master"("shift_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "user_shifts_user_id_idx" ON "user_shifts"("user_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "user_shifts_shift_id_idx" ON "user_shifts"("shift_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "vendor_masters_status_idx" ON "vendor_masters"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "vendor_masters_deleted_at_idx" ON "vendor_masters"("deleted_at");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "vendor_masters_record_approval_status_idx" ON "vendor_masters"("record_approval_status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "vendor_materials_vendor_id_idx" ON "vendor_materials"("vendor_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "vendor_materials_material_id_idx" ON "vendor_materials"("material_id");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "vendor_materials_vendor_id_material_id_key" ON "vendor_materials"("vendor_id", "material_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "vendor_skus_vendor_id_idx" ON "vendor_skus"("vendor_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "vendor_skus_sku_id_idx" ON "vendor_skus"("sku_id");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "vendor_skus_vendor_id_sku_id_key" ON "vendor_skus"("vendor_id", "sku_id");

