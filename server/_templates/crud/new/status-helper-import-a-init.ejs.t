---
inject: true
to: src/application/helpers/status.helper.ts
before: "import { BranchStatus, UserStatus } from '@prisma/client';"
skip_if: HYGEN_STATUS_ENUM_IMPORTS
---
import {
  BranchStatus,
  UserStatus,
  // HYGEN_STATUS_ENUM_IMPORTS
} from '@prisma/client';
