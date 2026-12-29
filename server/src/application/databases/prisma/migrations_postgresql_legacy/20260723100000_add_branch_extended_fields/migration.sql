ALTER TABLE "branch_masters" ADD COLUMN IF NOT EXISTS "pin" VARCHAR(6);
ALTER TABLE "branch_masters" ADD COLUMN IF NOT EXISTS "lat" DECIMAL(10,7);
ALTER TABLE "branch_masters" ADD COLUMN IF NOT EXISTS "long" DECIMAL(10,7);
ALTER TABLE "branch_masters" ADD COLUMN IF NOT EXISTS "ro_type_id" INTEGER;
ALTER TABLE "branch_masters" ADD COLUMN IF NOT EXISTS "ro_ownership_type_id" INTEGER;
ALTER TABLE "branch_masters" ADD COLUMN IF NOT EXISTS "menu_card_id" INTEGER;
ALTER TABLE "branch_masters" ADD COLUMN IF NOT EXISTS "account_name" VARCHAR(150);
ALTER TABLE "branch_masters" ADD COLUMN IF NOT EXISTS "account_number" VARCHAR(50);
ALTER TABLE "branch_masters" ADD COLUMN IF NOT EXISTS "ifsc" VARCHAR(11);
ALTER TABLE "branch_masters" ADD COLUMN IF NOT EXISTS "upi_id" VARCHAR(100);

CREATE INDEX IF NOT EXISTS "branch_masters_ro_type_id_idx" ON "branch_masters"("ro_type_id");
CREATE INDEX IF NOT EXISTS "branch_masters_ro_ownership_type_id_idx" ON "branch_masters"("ro_ownership_type_id");
CREATE INDEX IF NOT EXISTS "branch_masters_menu_card_id_idx" ON "branch_masters"("menu_card_id");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'branch_masters_ro_type_id_fkey') THEN
    ALTER TABLE "branch_masters"
      ADD CONSTRAINT "branch_masters_ro_type_id_fkey"
      FOREIGN KEY ("ro_type_id") REFERENCES "ro_types"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'branch_masters_ro_ownership_type_id_fkey') THEN
    ALTER TABLE "branch_masters"
      ADD CONSTRAINT "branch_masters_ro_ownership_type_id_fkey"
      FOREIGN KEY ("ro_ownership_type_id") REFERENCES "ro_ownership_types"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'branch_masters_menu_card_id_fkey') THEN
    ALTER TABLE "branch_masters"
      ADD CONSTRAINT "branch_masters_menu_card_id_fkey"
      FOREIGN KEY ("menu_card_id") REFERENCES "menu_card_masters"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
