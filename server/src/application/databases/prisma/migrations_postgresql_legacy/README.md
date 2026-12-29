# PostgreSQL migration archive

These migrations were used when the project targeted PostgreSQL. The app now uses **SQLite** (`schema.base.prisma` → `provider = "sqlite"`).

Do not add new folders here. For schema changes:

1. Update `prisma/models/*.prisma` (and enums).
2. Run `npm run prisma:migrate` (local `db push`) or regenerate the SQLite baseline:
   - `node scripts/generate-sqlite-baseline-migration.cjs`
3. Commit model changes and an updated `migrations/20261229163000_sqlite_ensure_prisma_schema/migration.sql` when you need `prisma migrate deploy` to stay in sync on other machines.

Active SQLite migration history lives in `../migrations/`.