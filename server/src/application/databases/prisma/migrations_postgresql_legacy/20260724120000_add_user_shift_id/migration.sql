-- AlterTable: add primary shift_id on user_master
ALTER TABLE "user_master" ADD COLUMN IF NOT EXISTS "shift_id" INTEGER;

-- CreateIndex
CREATE INDEX IF NOT EXISTS "user_master_shift_id_idx" ON "user_master"("shift_id");

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'user_master_shift_id_fkey') THEN
    ALTER TABLE "user_master"
      ADD CONSTRAINT "user_master_shift_id_fkey"
      FOREIGN KEY ("shift_id") REFERENCES "shift_masters"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

-- CreateTable: many-to-many user <-> shift junction
CREATE TABLE IF NOT EXISTS "user_shifts" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "shift_id" INTEGER NOT NULL,
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_shifts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "user_shifts_user_id_idx" ON "user_shifts"("user_id");
CREATE INDEX IF NOT EXISTS "user_shifts_shift_id_idx" ON "user_shifts"("shift_id");

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'user_shifts_user_id_fkey') THEN
    ALTER TABLE "user_shifts"
      ADD CONSTRAINT "user_shifts_user_id_fkey"
      FOREIGN KEY ("user_id") REFERENCES "user_master"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'user_shifts_shift_id_fkey') THEN
    ALTER TABLE "user_shifts"
      ADD CONSTRAINT "user_shifts_shift_id_fkey"
      FOREIGN KEY ("shift_id") REFERENCES "shift_masters"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
