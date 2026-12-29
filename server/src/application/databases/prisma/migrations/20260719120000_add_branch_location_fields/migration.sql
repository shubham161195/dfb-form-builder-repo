-- AlterTable
ALTER TABLE "branch_masters" ADD COLUMN IF NOT EXISTS "contact_no" VARCHAR(20);
ALTER TABLE "branch_masters" ADD COLUMN IF NOT EXISTS "state_id" INTEGER;
ALTER TABLE "branch_masters" ADD COLUMN IF NOT EXISTS "district_id" INTEGER;
ALTER TABLE "branch_masters" ADD COLUMN IF NOT EXISTS "city_id" INTEGER;

-- CreateIndex
CREATE INDEX IF NOT EXISTS "branch_masters_state_id_idx" ON "branch_masters"("state_id");
CREATE INDEX IF NOT EXISTS "branch_masters_district_id_idx" ON "branch_masters"("district_id");
CREATE INDEX IF NOT EXISTS "branch_masters_city_id_idx" ON "branch_masters"("city_id");

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'branch_masters_state_id_fkey') THEN
    ALTER TABLE "branch_masters"
      ADD CONSTRAINT "branch_masters_state_id_fkey"
      FOREIGN KEY ("state_id") REFERENCES "state_masters"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'branch_masters_district_id_fkey') THEN
    ALTER TABLE "branch_masters"
      ADD CONSTRAINT "branch_masters_district_id_fkey"
      FOREIGN KEY ("district_id") REFERENCES "district_masters"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'branch_masters_city_id_fkey') THEN
    ALTER TABLE "branch_masters"
      ADD CONSTRAINT "branch_masters_city_id_fkey"
      FOREIGN KEY ("city_id") REFERENCES "city_masters"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
