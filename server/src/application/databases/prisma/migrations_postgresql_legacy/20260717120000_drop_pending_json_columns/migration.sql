-- Drop hybrid pending JSON columns (previous/proposed data lives in approval store).

ALTER TABLE "user_master" DROP COLUMN IF EXISTS "pending_previous_data";
ALTER TABLE "user_master" DROP COLUMN IF EXISTS "pending_proposed_data";

ALTER TABLE "branch_masters" DROP COLUMN IF EXISTS "pending_previous_data";
ALTER TABLE "branch_masters" DROP COLUMN IF EXISTS "pending_proposed_data";

ALTER TABLE "menus" DROP COLUMN IF EXISTS "pending_previous_data";
ALTER TABLE "menus" DROP COLUMN IF EXISTS "pending_proposed_data";

ALTER TABLE "roles" DROP COLUMN IF EXISTS "pending_previous_data";
ALTER TABLE "roles" DROP COLUMN IF EXISTS "pending_proposed_data";
