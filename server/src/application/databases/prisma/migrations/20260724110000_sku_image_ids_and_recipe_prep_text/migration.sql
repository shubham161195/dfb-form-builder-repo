-- SKU: replace image_url1/2/3 with image_id1/2/3 FKs to image_libraries
-- Recipe: recipe_preparation JSONB -> TEXT

ALTER TABLE "sku_masters" ADD COLUMN IF NOT EXISTS "image_id1" INTEGER;
ALTER TABLE "sku_masters" ADD COLUMN IF NOT EXISTS "image_id2" INTEGER;
ALTER TABLE "sku_masters" ADD COLUMN IF NOT EXISTS "image_id3" INTEGER;

ALTER TABLE "sku_masters" DROP COLUMN IF EXISTS "image_url1";
ALTER TABLE "sku_masters" DROP COLUMN IF EXISTS "image_url2";
ALTER TABLE "sku_masters" DROP COLUMN IF EXISTS "image_url3";

CREATE INDEX IF NOT EXISTS "sku_masters_image_id1_idx" ON "sku_masters"("image_id1");
CREATE INDEX IF NOT EXISTS "sku_masters_image_id2_idx" ON "sku_masters"("image_id2");
CREATE INDEX IF NOT EXISTS "sku_masters_image_id3_idx" ON "sku_masters"("image_id3");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'sku_masters_image_id1_fkey') THEN
    ALTER TABLE "sku_masters"
      ADD CONSTRAINT "sku_masters_image_id1_fkey"
      FOREIGN KEY ("image_id1") REFERENCES "image_libraries"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'sku_masters_image_id2_fkey') THEN
    ALTER TABLE "sku_masters"
      ADD CONSTRAINT "sku_masters_image_id2_fkey"
      FOREIGN KEY ("image_id2") REFERENCES "image_libraries"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'sku_masters_image_id3_fkey') THEN
    ALTER TABLE "sku_masters"
      ADD CONSTRAINT "sku_masters_image_id3_fkey"
      FOREIGN KEY ("image_id3") REFERENCES "image_libraries"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

ALTER TABLE "recipe_masters"
  ALTER COLUMN "recipe_preparation" TYPE TEXT
  USING (
    CASE
      WHEN "recipe_preparation" IS NULL THEN NULL
      ELSE "recipe_preparation"::text
    END
  );
