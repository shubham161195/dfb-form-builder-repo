-- CreateTable
CREATE TABLE IF NOT EXISTS "vendor_skus" (
    "id" SERIAL NOT NULL,
    "vendor_id" INTEGER NOT NULL,
    "sku_id" INTEGER NOT NULL,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vendor_skus_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "vendor_materials" (
    "id" SERIAL NOT NULL,
    "vendor_id" INTEGER NOT NULL,
    "material_id" INTEGER NOT NULL,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vendor_materials_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "vendor_skus_vendor_id_sku_id_key" ON "vendor_skus"("vendor_id", "sku_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "vendor_skus_vendor_id_idx" ON "vendor_skus"("vendor_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "vendor_skus_sku_id_idx" ON "vendor_skus"("sku_id");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "vendor_materials_vendor_id_material_id_key" ON "vendor_materials"("vendor_id", "material_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "vendor_materials_vendor_id_idx" ON "vendor_materials"("vendor_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "vendor_materials_material_id_idx" ON "vendor_materials"("material_id");

-- AddForeignKey
DO $$
BEGIN
  ALTER TABLE "vendor_skus" ADD CONSTRAINT "vendor_skus_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendor_masters"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE "vendor_skus" ADD CONSTRAINT "vendor_skus_sku_id_fkey" FOREIGN KEY ("sku_id") REFERENCES "sku_masters"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE "vendor_materials" ADD CONSTRAINT "vendor_materials_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendor_masters"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE "vendor_materials" ADD CONSTRAINT "vendor_materials_material_id_fkey" FOREIGN KEY ("material_id") REFERENCES "materials"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
