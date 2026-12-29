-- Align asset_types and assets timestamps with project convention (unix seconds as INTEGER)
-- Idempotent: skips conversion when columns are already INTEGER.

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'asset_types'
      AND column_name = 'deleted_at' AND data_type <> 'integer'
  ) THEN
    ALTER TABLE "asset_types"
      ALTER COLUMN "deleted_at" TYPE INTEGER USING (
        CASE WHEN "deleted_at" IS NULL THEN NULL
        ELSE EXTRACT(EPOCH FROM "deleted_at")::INTEGER END
      );
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'asset_types'
      AND column_name = 'created_at' AND data_type <> 'integer'
  ) THEN
    ALTER TABLE "asset_types"
      ALTER COLUMN "created_at" DROP DEFAULT,
      ALTER COLUMN "created_at" TYPE INTEGER USING EXTRACT(EPOCH FROM "created_at")::INTEGER,
      ALTER COLUMN "updated_at" TYPE INTEGER USING EXTRACT(EPOCH FROM "updated_at")::INTEGER,
      ALTER COLUMN "created_at" SET DEFAULT 0,
      ALTER COLUMN "updated_at" SET DEFAULT 0;
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'assets'
      AND column_name = 'deleted_at' AND data_type <> 'integer'
  ) THEN
    ALTER TABLE "assets"
      ALTER COLUMN "deleted_at" TYPE INTEGER USING (
        CASE WHEN "deleted_at" IS NULL THEN NULL
        ELSE EXTRACT(EPOCH FROM "deleted_at")::INTEGER END
      );
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'assets'
      AND column_name = 'created_at' AND data_type <> 'integer'
  ) THEN
    ALTER TABLE "assets"
      ALTER COLUMN "created_at" DROP DEFAULT,
      ALTER COLUMN "created_at" TYPE INTEGER USING EXTRACT(EPOCH FROM "created_at")::INTEGER,
      ALTER COLUMN "updated_at" TYPE INTEGER USING EXTRACT(EPOCH FROM "updated_at")::INTEGER,
      ALTER COLUMN "created_at" SET DEFAULT 0,
      ALTER COLUMN "updated_at" SET DEFAULT 0;
  END IF;
END $$;
