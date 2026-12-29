-- Rename misspelled watage_reason column to wastage_reason on waste_masters
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'waste_masters'
      AND column_name = 'watage_reason'
  ) THEN
    ALTER TABLE "waste_masters" RENAME COLUMN "watage_reason" TO "wastage_reason";
  END IF;
END $$;
