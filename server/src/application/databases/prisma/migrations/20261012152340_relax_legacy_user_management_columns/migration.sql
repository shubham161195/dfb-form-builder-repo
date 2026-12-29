-- Older versions of this table had required form fields that are no longer used.
-- Make the cleanup safe across databases where those legacy columns are absent
-- or were already made nullable.
DO $migration$
DECLARE
  legacy_column TEXT;
BEGIN
  FOREACH legacy_column IN ARRAY ARRAY['name', 'email', 'age', 'isActive', 'joiningDate']
  LOOP
    IF EXISTS (
      SELECT 1
        FROM information_schema.columns
       WHERE table_schema = current_schema()
         AND table_name = 'user_managements'
         AND column_name = legacy_column
         AND is_nullable = 'NO'
    ) THEN
      EXECUTE format('ALTER TABLE "user_managements" ALTER COLUMN %I DROP NOT NULL', legacy_column);
    END IF;
  END LOOP;
END
$migration$;
