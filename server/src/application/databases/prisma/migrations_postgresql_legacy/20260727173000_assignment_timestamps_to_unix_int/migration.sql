-- Convert assignment junction created_at / updated_at from TIMESTAMP to INTEGER (unix seconds)

ALTER TABLE "branch_vendor_skus"
  ALTER COLUMN "created_at" DROP DEFAULT,
  ALTER COLUMN "created_at" TYPE INTEGER USING EXTRACT(EPOCH FROM "created_at")::INTEGER,
  ALTER COLUMN "updated_at" TYPE INTEGER USING EXTRACT(EPOCH FROM "updated_at")::INTEGER,
  ALTER COLUMN "created_at" SET DEFAULT 0,
  ALTER COLUMN "updated_at" SET DEFAULT 0;

ALTER TABLE "branch_vendor_materials"
  ALTER COLUMN "created_at" DROP DEFAULT,
  ALTER COLUMN "created_at" TYPE INTEGER USING EXTRACT(EPOCH FROM "created_at")::INTEGER,
  ALTER COLUMN "updated_at" TYPE INTEGER USING EXTRACT(EPOCH FROM "updated_at")::INTEGER,
  ALTER COLUMN "created_at" SET DEFAULT 0,
  ALTER COLUMN "updated_at" SET DEFAULT 0;

ALTER TABLE "vendor_skus"
  ALTER COLUMN "created_at" DROP DEFAULT,
  ALTER COLUMN "created_at" TYPE INTEGER USING EXTRACT(EPOCH FROM "created_at")::INTEGER,
  ALTER COLUMN "updated_at" TYPE INTEGER USING EXTRACT(EPOCH FROM "updated_at")::INTEGER,
  ALTER COLUMN "created_at" SET DEFAULT 0,
  ALTER COLUMN "updated_at" SET DEFAULT 0;

ALTER TABLE "vendor_materials"
  ALTER COLUMN "created_at" DROP DEFAULT,
  ALTER COLUMN "created_at" TYPE INTEGER USING EXTRACT(EPOCH FROM "created_at")::INTEGER,
  ALTER COLUMN "updated_at" TYPE INTEGER USING EXTRACT(EPOCH FROM "updated_at")::INTEGER,
  ALTER COLUMN "created_at" SET DEFAULT 0,
  ALTER COLUMN "updated_at" SET DEFAULT 0;
