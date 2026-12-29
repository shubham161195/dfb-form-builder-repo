-- AlterTable
ALTER TABLE "user_master" ADD COLUMN IF NOT EXISTS "mobile_no2" VARCHAR(20);
ALTER TABLE "user_master" ADD COLUMN IF NOT EXISTS "remarks" TEXT;
ALTER TABLE "user_master" ADD COLUMN IF NOT EXISTS "photo_id" INTEGER;

-- CreateIndex
CREATE INDEX IF NOT EXISTS "user_master_photo_id_idx" ON "user_master"("photo_id");

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'user_master_photo_id_fkey') THEN
    ALTER TABLE "user_master"
      ADD CONSTRAINT "user_master_photo_id_fkey"
      FOREIGN KEY ("photo_id") REFERENCES "file_metadata"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
