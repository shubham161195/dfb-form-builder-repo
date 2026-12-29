---
inject: true
to: src/application/helpers/status.helper.ts
before: "import { BranchStatus, UserStatus } from '@prisma/client';"
skip_if: HYGEN_LEGACY_STATUS_IMPORT_REMOVED
---
/* HYGEN_LEGACY_STATUS_IMPORT_REMOVED
