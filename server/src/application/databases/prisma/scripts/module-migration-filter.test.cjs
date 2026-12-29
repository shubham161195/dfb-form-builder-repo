const assert = require('node:assert/strict');
const test = require('node:test');
const { filterModuleMigrationSql } = require('./module-migration-filter.cjs');

// ***** Start Form Builder Testing *****
test('keeps only additive SQL for the requested generated module', () => {
  const diff = `
-- DropTable
DROP TABLE "user_managements";

-- CreateEnum
CREATE TYPE "qa_form_status_enum" AS ENUM ('active', 'inactive');

-- CreateEnum
CREATE TYPE "other_form_status_enum" AS ENUM ('active', 'inactive');

-- CreateTable
CREATE TABLE "qa_forms" ("id" SERIAL NOT NULL, CONSTRAINT "qa_forms_pkey" PRIMARY KEY ("id"));

-- CreateTable
CREATE TABLE "other_forms" ("id" SERIAL NOT NULL, CONSTRAINT "other_forms_pkey" PRIMARY KEY ("id"));

-- CreateIndex
CREATE INDEX "qa_forms_status_idx" ON "qa_forms"("status");
CREATE INDEX "other_forms_status_idx" ON "other_forms"("status");

-- AddForeignKey
ALTER TABLE "qa_forms" ADD CONSTRAINT "qa_forms_state_id_fkey" FOREIGN KEY ("state_id") REFERENCES "state_masters"("id");
ALTER TABLE "other_forms" ADD CONSTRAINT "other_forms_state_id_fkey" FOREIGN KEY ("state_id") REFERENCES "state_masters"("id");
`;

  const migration = filterModuleMigrationSql(diff, 'qaForm');

  assert.match(migration, /CREATE TYPE "qa_form_status_enum"/);
  assert.match(migration, /CREATE TABLE IF NOT EXISTS "qa_forms"/);
  assert.match(migration, /CREATE INDEX IF NOT EXISTS "qa_forms_status_idx"/);
  assert.match(migration, /ALTER TABLE "qa_forms" ADD CONSTRAINT/);
  assert.doesNotMatch(migration, /DROP TABLE|other_forms|other_form_status_enum/);
});

test('refuses to create a migration without the module table', () => {
  assert.throws(
    () => filterModuleMigrationSql('-- DropTable\nDROP TABLE "old_table";', 'qaForm'),
    /did not contain a new "qa_forms" table/
  );
});
// **** End Form Builder Testing ****
