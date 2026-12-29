-- Align waste_masters timestamps with project convention (unix seconds as INTEGER).
-- Check each column before converting so failed, partially applied migrations can
-- safely be replayed by the deployment recovery script.
DO $migration$
DECLARE
  column_type TEXT;
  timestamp_column TEXT;
BEGIN
  SELECT data_type
    INTO column_type
    FROM information_schema.columns
   WHERE table_schema = current_schema()
     AND table_name = 'waste_masters'
     AND column_name = 'deleted_at';

  IF column_type IN ('timestamp without time zone', 'timestamp with time zone') THEN
    EXECUTE 'ALTER TABLE "waste_masters" ALTER COLUMN "deleted_at" TYPE INTEGER USING EXTRACT(EPOCH FROM "deleted_at")::INTEGER';
  ELSIF column_type IS DISTINCT FROM 'integer' THEN
    RAISE EXCEPTION 'Unexpected waste_masters.deleted_at type: %', column_type;
  END IF;

  FOREACH timestamp_column IN ARRAY ARRAY['created_at', 'updated_at']
  LOOP
    SELECT data_type
      INTO column_type
      FROM information_schema.columns
     WHERE table_schema = current_schema()
       AND table_name = 'waste_masters'
       AND column_name = timestamp_column;

    IF column_type IN ('timestamp without time zone', 'timestamp with time zone') THEN
      EXECUTE format('ALTER TABLE "waste_masters" ALTER COLUMN %I DROP DEFAULT', timestamp_column);
      EXECUTE format(
        'ALTER TABLE "waste_masters" ALTER COLUMN %I TYPE INTEGER USING EXTRACT(EPOCH FROM %I)::INTEGER',
        timestamp_column,
        timestamp_column
      );
    ELSIF column_type IS DISTINCT FROM 'integer' THEN
      RAISE EXCEPTION 'Unexpected waste_masters.% type: %', timestamp_column, column_type;
    END IF;

    EXECUTE format('ALTER TABLE "waste_masters" ALTER COLUMN %I SET DEFAULT 0', timestamp_column);
  END LOOP;
END
$migration$;
