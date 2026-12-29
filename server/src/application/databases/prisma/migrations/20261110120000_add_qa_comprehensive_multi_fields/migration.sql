ALTER TABLE "qa_comprehensive_field_coverage20261105s"
  ADD COLUMN IF NOT EXISTS "multi_select" JSONB,
  ADD COLUMN IF NOT EXISTS "multi_image" JSONB,
  ADD COLUMN IF NOT EXISTS "multi_file" JSONB;
