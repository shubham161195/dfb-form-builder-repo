-- Allow duplicate user_shifts rows for assignment history.
-- Each create/update with a shift_id inserts a new history record.
DROP INDEX IF EXISTS "user_shifts_user_id_shift_id_key";
