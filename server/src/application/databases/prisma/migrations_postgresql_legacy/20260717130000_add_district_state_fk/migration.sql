-- Add district_masters.state_id → state_masters.id FK

CREATE INDEX IF NOT EXISTS "district_masters_state_id_idx" ON "district_masters"("state_id");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'district_masters_state_id_fkey') THEN
    ALTER TABLE "district_masters"
      ADD CONSTRAINT "district_masters_state_id_fkey"
      FOREIGN KEY ("state_id") REFERENCES "state_masters"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
