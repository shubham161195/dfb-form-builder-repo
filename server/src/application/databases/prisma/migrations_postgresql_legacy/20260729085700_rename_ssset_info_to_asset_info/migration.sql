-- Rename misspelled ssset_info column to asset_info on assets
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'assets'
      AND column_name = 'ssset_info'
  ) THEN
    ALTER TABLE "assets" RENAME COLUMN "ssset_info" TO "asset_info";
  END IF;
END $$;
