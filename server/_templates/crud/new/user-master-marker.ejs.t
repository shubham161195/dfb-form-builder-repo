---
inject: true
to: src/application/databases/prisma/models/user-master.prisma
before: "  @@index([email])"
skip_if: HYGEN_USER_RELATIONS
---
  // HYGEN_USER_RELATIONS
