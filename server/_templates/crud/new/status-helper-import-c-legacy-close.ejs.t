---
inject: true
to: src/application/helpers/status.helper.ts
after: "import { BranchStatus, UserStatus } from '@prisma/client';"
skip_if: HYGEN_LEGACY_STATUS_IMPORT_CLOSED
---
*/
// HYGEN_LEGACY_STATUS_IMPORT_CLOSED
