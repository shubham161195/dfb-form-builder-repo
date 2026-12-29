-- CreateEnum
CREATE TYPE "user_status_enum" AS ENUM ('active', 'inactive', 'deleted');

-- CreateEnum
CREATE TYPE "branch_status_enum" AS ENUM ('active', 'inactive');

-- CreateEnum
CREATE TYPE "file_status_enum" AS ENUM ('active', 'inactive', 'deleted');

-- CreateEnum
CREATE TYPE "country_status_enum" AS ENUM ('active', 'inactive');

-- CreateTable
CREATE TABLE "user_master" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "mobile" VARCHAR(20),
    "password" VARCHAR(255) NOT NULL,
    "role_id" INTEGER,
    "branch_id" INTEGER,
    "status" "user_status_enum" NOT NULL DEFAULT 'active',
    "last_login" TIMESTAMP(3),
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_master_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "branch_masters" (
    "id" SERIAL NOT NULL,
    "branch_name" VARCHAR(150) NOT NULL,
    "branch_code" VARCHAR(50) NOT NULL,
    "address" TEXT,
    "status" "branch_status_enum" NOT NULL DEFAULT 'active',
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "branch_masters_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_branches" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "branch_id" INTEGER NOT NULL,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_branches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "roles" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" TEXT,
    "status" BOOLEAN NOT NULL DEFAULT true,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "menus" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "route" VARCHAR(255) NOT NULL,
    "parent_id" INTEGER,
    "icon" VARCHAR(255),
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "menus_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "role_menu_permissions" (
    "id" SERIAL NOT NULL,
    "role_id" INTEGER NOT NULL,
    "menu_id" INTEGER NOT NULL,
    "can_view" BOOLEAN NOT NULL DEFAULT false,
    "can_add" BOOLEAN NOT NULL DEFAULT false,
    "can_edit" BOOLEAN NOT NULL DEFAULT false,
    "can_delete" BOOLEAN NOT NULL DEFAULT false,
    "can_export" BOOLEAN NOT NULL DEFAULT false,
    "can_status" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "role_menu_permissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "permissions" (
    "id" SERIAL NOT NULL,
    "key" VARCHAR(50) NOT NULL,
    "label" VARCHAR(100) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "permissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "file_metadata" (
    "id" SERIAL NOT NULL,
    "original_name" VARCHAR(255) NOT NULL,
    "storage_key" VARCHAR(500) NOT NULL,
    "bucket" VARCHAR(255) NOT NULL,
    "mime_type" VARCHAR(100) NOT NULL,
    "size" INTEGER NOT NULL,
    "url" TEXT NOT NULL,
    "etag" VARCHAR(255),
    "category" VARCHAR(100),
    "description" TEXT,
    "metadata" TEXT,
    "status" "file_status_enum" NOT NULL DEFAULT 'active',
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "file_metadata_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "country_masters" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "code" VARCHAR(3) NOT NULL,
    "currency_code" VARCHAR(3),
    "status" "country_status_enum" NOT NULL DEFAULT 'active',
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "country_masters_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "user_master_email_key" ON "user_master"("email");

-- CreateIndex
CREATE INDEX "user_master_email_idx" ON "user_master"("email");

-- CreateIndex
CREATE INDEX "user_master_role_id_idx" ON "user_master"("role_id");

-- CreateIndex
CREATE INDEX "user_master_branch_id_idx" ON "user_master"("branch_id");

-- CreateIndex
CREATE INDEX "user_master_status_idx" ON "user_master"("status");

-- CreateIndex
CREATE UNIQUE INDEX "branch_masters_branch_code_key" ON "branch_masters"("branch_code");

-- CreateIndex
CREATE INDEX "branch_masters_branch_code_idx" ON "branch_masters"("branch_code");

-- CreateIndex
CREATE INDEX "branch_masters_status_idx" ON "branch_masters"("status");

-- CreateIndex
CREATE INDEX "user_branches_user_id_idx" ON "user_branches"("user_id");

-- CreateIndex
CREATE INDEX "user_branches_branch_id_idx" ON "user_branches"("branch_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_branches_user_id_branch_id_key" ON "user_branches"("user_id", "branch_id");

-- CreateIndex
CREATE UNIQUE INDEX "roles_name_key" ON "roles"("name");

-- CreateIndex
CREATE INDEX "roles_name_idx" ON "roles"("name");

-- CreateIndex
CREATE INDEX "roles_status_idx" ON "roles"("status");

-- CreateIndex
CREATE INDEX "menus_parent_id_idx" ON "menus"("parent_id");

-- CreateIndex
CREATE INDEX "menus_route_idx" ON "menus"("route");

-- CreateIndex
CREATE INDEX "menus_is_active_idx" ON "menus"("is_active");

-- CreateIndex
CREATE INDEX "role_menu_permissions_role_id_idx" ON "role_menu_permissions"("role_id");

-- CreateIndex
CREATE INDEX "role_menu_permissions_menu_id_idx" ON "role_menu_permissions"("menu_id");

-- CreateIndex
CREATE UNIQUE INDEX "role_menu_permissions_role_id_menu_id_key" ON "role_menu_permissions"("role_id", "menu_id");

-- CreateIndex
CREATE UNIQUE INDEX "permissions_key_key" ON "permissions"("key");

-- CreateIndex
CREATE INDEX "permissions_key_idx" ON "permissions"("key");

-- CreateIndex
CREATE UNIQUE INDEX "file_metadata_storage_key_key" ON "file_metadata"("storage_key");

-- CreateIndex
CREATE INDEX "file_metadata_bucket_idx" ON "file_metadata"("bucket");

-- CreateIndex
CREATE INDEX "file_metadata_status_idx" ON "file_metadata"("status");

-- CreateIndex
CREATE INDEX "file_metadata_created_by_idx" ON "file_metadata"("created_by");

-- CreateIndex
CREATE UNIQUE INDEX "country_masters_code_key" ON "country_masters"("code");

-- CreateIndex
CREATE INDEX "country_masters_code_idx" ON "country_masters"("code");

-- CreateIndex
CREATE INDEX "country_masters_status_idx" ON "country_masters"("status");

-- AddForeignKey
ALTER TABLE "user_master" ADD CONSTRAINT "user_master_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_master" ADD CONSTRAINT "user_master_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branch_masters"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_master" ADD CONSTRAINT "user_master_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "user_master"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_master" ADD CONSTRAINT "user_master_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "user_master"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "branch_masters" ADD CONSTRAINT "branch_masters_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "user_master"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "branch_masters" ADD CONSTRAINT "branch_masters_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "user_master"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_branches" ADD CONSTRAINT "user_branches_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user_master"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_branches" ADD CONSTRAINT "user_branches_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branch_masters"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "roles" ADD CONSTRAINT "roles_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "user_master"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "roles" ADD CONSTRAINT "roles_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "user_master"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menus" ADD CONSTRAINT "menus_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "menus"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_menu_permissions" ADD CONSTRAINT "role_menu_permissions_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_menu_permissions" ADD CONSTRAINT "role_menu_permissions_menu_id_fkey" FOREIGN KEY ("menu_id") REFERENCES "menus"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "file_metadata" ADD CONSTRAINT "file_metadata_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "user_master"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "file_metadata" ADD CONSTRAINT "file_metadata_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "user_master"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "country_masters" ADD CONSTRAINT "country_masters_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "user_master"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "country_masters" ADD CONSTRAINT "country_masters_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "user_master"("id") ON DELETE SET NULL ON UPDATE CASCADE;
