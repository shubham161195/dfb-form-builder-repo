-- Convert remaining TIMESTAMP date/time columns to INTEGER (unix seconds)
-- deleted_at / last_login stay nullable (NULL = absent)
-- login_time is NOT NULL

-- Soft-delete columns
ALTER TABLE "branch_masters"
  ALTER COLUMN "deleted_at" TYPE INTEGER USING (
    CASE WHEN "deleted_at" IS NULL THEN NULL ELSE EXTRACT(EPOCH FROM "deleted_at")::INTEGER END
  );

ALTER TABLE "vendor_masters"
  ALTER COLUMN "deleted_at" TYPE INTEGER USING (
    CASE WHEN "deleted_at" IS NULL THEN NULL ELSE EXTRACT(EPOCH FROM "deleted_at")::INTEGER END
  );

ALTER TABLE "sku_masters"
  ALTER COLUMN "deleted_at" TYPE INTEGER USING (
    CASE WHEN "deleted_at" IS NULL THEN NULL ELSE EXTRACT(EPOCH FROM "deleted_at")::INTEGER END
  );

ALTER TABLE "materials"
  ALTER COLUMN "deleted_at" TYPE INTEGER USING (
    CASE WHEN "deleted_at" IS NULL THEN NULL ELSE EXTRACT(EPOCH FROM "deleted_at")::INTEGER END
  );

ALTER TABLE "state_masters"
  ALTER COLUMN "deleted_at" TYPE INTEGER USING (
    CASE WHEN "deleted_at" IS NULL THEN NULL ELSE EXTRACT(EPOCH FROM "deleted_at")::INTEGER END
  );

ALTER TABLE "district_masters"
  ALTER COLUMN "deleted_at" TYPE INTEGER USING (
    CASE WHEN "deleted_at" IS NULL THEN NULL ELSE EXTRACT(EPOCH FROM "deleted_at")::INTEGER END
  );

ALTER TABLE "city_masters"
  ALTER COLUMN "deleted_at" TYPE INTEGER USING (
    CASE WHEN "deleted_at" IS NULL THEN NULL ELSE EXTRACT(EPOCH FROM "deleted_at")::INTEGER END
  );

ALTER TABLE "user_master"
  ALTER COLUMN "deleted_at" TYPE INTEGER USING (
    CASE WHEN "deleted_at" IS NULL THEN NULL ELSE EXTRACT(EPOCH FROM "deleted_at")::INTEGER END
  ),
  ALTER COLUMN "last_login" TYPE INTEGER USING (
    CASE WHEN "last_login" IS NULL THEN NULL ELSE EXTRACT(EPOCH FROM "last_login")::INTEGER END
  );

ALTER TABLE "recipe_masters"
  ALTER COLUMN "deleted_at" TYPE INTEGER USING (
    CASE WHEN "deleted_at" IS NULL THEN NULL ELSE EXTRACT(EPOCH FROM "deleted_at")::INTEGER END
  );

ALTER TABLE "image_libraries"
  ALTER COLUMN "deleted_at" TYPE INTEGER USING (
    CASE WHEN "deleted_at" IS NULL THEN NULL ELSE EXTRACT(EPOCH FROM "deleted_at")::INTEGER END
  );

ALTER TABLE "shift_masters"
  ALTER COLUMN "deleted_at" TYPE INTEGER USING (
    CASE WHEN "deleted_at" IS NULL THEN NULL ELSE EXTRACT(EPOCH FROM "deleted_at")::INTEGER END
  );

ALTER TABLE "ro_types"
  ALTER COLUMN "deleted_at" TYPE INTEGER USING (
    CASE WHEN "deleted_at" IS NULL THEN NULL ELSE EXTRACT(EPOCH FROM "deleted_at")::INTEGER END
  );

ALTER TABLE "ro_ownership_types"
  ALTER COLUMN "deleted_at" TYPE INTEGER USING (
    CASE WHEN "deleted_at" IS NULL THEN NULL ELSE EXTRACT(EPOCH FROM "deleted_at")::INTEGER END
  );

ALTER TABLE "menu_card_masters"
  ALTER COLUMN "deleted_at" TYPE INTEGER USING (
    CASE WHEN "deleted_at" IS NULL THEN NULL ELSE EXTRACT(EPOCH FROM "deleted_at")::INTEGER END
  );

ALTER TABLE "customers"
  ALTER COLUMN "deleted_at" TYPE INTEGER USING (
    CASE WHEN "deleted_at" IS NULL THEN NULL ELSE EXTRACT(EPOCH FROM "deleted_at")::INTEGER END
  );

ALTER TABLE "default_recipe_masters"
  ALTER COLUMN "deleted_at" TYPE INTEGER USING (
    CASE WHEN "deleted_at" IS NULL THEN NULL ELSE EXTRACT(EPOCH FROM "deleted_at")::INTEGER END
  );

ALTER TABLE "roles"
  ALTER COLUMN "deleted_at" TYPE INTEGER USING (
    CASE WHEN "deleted_at" IS NULL THEN NULL ELSE EXTRACT(EPOCH FROM "deleted_at")::INTEGER END
  );

ALTER TABLE "menus"
  ALTER COLUMN "deleted_at" TYPE INTEGER USING (
    CASE WHEN "deleted_at" IS NULL THEN NULL ELSE EXTRACT(EPOCH FROM "deleted_at")::INTEGER END
  );

-- Login history
ALTER TABLE "login_history"
  ALTER COLUMN "login_time" DROP DEFAULT,
  ALTER COLUMN "login_time" TYPE INTEGER USING EXTRACT(EPOCH FROM "login_time")::INTEGER;
