-- Rebuild branch vendor junction tables to link branch → vendor_skus / vendor_materials
-- (earlier local schema used vendor_id+sku_id/material_id directly)

DROP TABLE IF EXISTS "branch_vendor_skus" CASCADE;
DROP TABLE IF EXISTS "branch_vendor_materials" CASCADE;

-- CreateTable
CREATE TABLE "branch_vendor_skus" (
    "id" SERIAL NOT NULL,
    "branch_id" INTEGER NOT NULL,
    "vendor_sku_id" INTEGER NOT NULL,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "branch_vendor_skus_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "branch_vendor_materials" (
    "id" SERIAL NOT NULL,
    "branch_id" INTEGER NOT NULL,
    "vendor_material_id" INTEGER NOT NULL,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "branch_vendor_materials_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "branch_vendor_skus_branch_id_vendor_sku_id_key" ON "branch_vendor_skus"("branch_id", "vendor_sku_id");
CREATE INDEX "branch_vendor_skus_branch_id_idx" ON "branch_vendor_skus"("branch_id");
CREATE INDEX "branch_vendor_skus_vendor_sku_id_idx" ON "branch_vendor_skus"("vendor_sku_id");

CREATE UNIQUE INDEX "branch_vendor_materials_branch_id_vendor_material_id_key" ON "branch_vendor_materials"("branch_id", "vendor_material_id");
CREATE INDEX "branch_vendor_materials_branch_id_idx" ON "branch_vendor_materials"("branch_id");
CREATE INDEX "branch_vendor_materials_vendor_material_id_idx" ON "branch_vendor_materials"("vendor_material_id");

-- AddForeignKey
ALTER TABLE "branch_vendor_skus" ADD CONSTRAINT "branch_vendor_skus_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branch_masters"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "branch_vendor_skus" ADD CONSTRAINT "branch_vendor_skus_vendor_sku_id_fkey" FOREIGN KEY ("vendor_sku_id") REFERENCES "vendor_skus"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "branch_vendor_materials" ADD CONSTRAINT "branch_vendor_materials_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branch_masters"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "branch_vendor_materials" ADD CONSTRAINT "branch_vendor_materials_vendor_material_id_fkey" FOREIGN KEY ("vendor_material_id") REFERENCES "vendor_materials"("id") ON DELETE CASCADE ON UPDATE CASCADE;
