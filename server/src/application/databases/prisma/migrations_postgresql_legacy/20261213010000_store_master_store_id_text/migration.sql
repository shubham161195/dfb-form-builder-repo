-- Store ID is the business identifier entered on the form.
-- The original module treated every *_id column as a foreign key, which made
-- store_id reference store_masters.id and rejected the first store.
ALTER TABLE "store_masters" DROP CONSTRAINT IF EXISTS "store_masters_store_id_fkey";

ALTER TABLE "store_masters"
  ALTER COLUMN "store_id" TYPE VARCHAR(255)
  USING COALESCE("store_id"::text, '');

ALTER TABLE "store_masters"
  ALTER COLUMN "store_id" SET NOT NULL;
