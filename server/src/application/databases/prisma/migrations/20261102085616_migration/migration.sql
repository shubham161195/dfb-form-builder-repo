-- DropForeignKey
ALTER TABLE "payroll_managments" DROP CONSTRAINT "payroll_managments_city_id_fkey";

-- DropForeignKey
ALTER TABLE "payroll_managments" DROP CONSTRAINT "payroll_managments_created_by_fkey";

-- DropForeignKey
ALTER TABLE "payroll_managments" DROP CONSTRAINT "payroll_managments_district_id_fkey";

-- DropForeignKey
ALTER TABLE "payroll_managments" DROP CONSTRAINT "payroll_managments_state_id_fkey";

-- DropForeignKey
ALTER TABLE "payroll_managments" DROP CONSTRAINT "payroll_managments_updated_by_fkey";

-- DropForeignKey
ALTER TABLE "qa_all_inputs_rechecks" DROP CONSTRAINT "qa_all_inputs_rechecks_city_id_fkey";

-- DropForeignKey
ALTER TABLE "qa_all_inputs_rechecks" DROP CONSTRAINT "qa_all_inputs_rechecks_created_by_fkey";

-- DropForeignKey
ALTER TABLE "qa_all_inputs_rechecks" DROP CONSTRAINT "qa_all_inputs_rechecks_district_id_fkey";

-- DropForeignKey
ALTER TABLE "qa_all_inputs_rechecks" DROP CONSTRAINT "qa_all_inputs_rechecks_state_id_fkey";

-- DropForeignKey
ALTER TABLE "qa_all_inputs_rechecks" DROP CONSTRAINT "qa_all_inputs_rechecks_updated_by_fkey";

-- DropForeignKey
ALTER TABLE "test_check1230s" DROP CONSTRAINT "test_check1230s_created_by_fkey";

-- DropForeignKey
ALTER TABLE "test_check1230s" DROP CONSTRAINT "test_check1230s_updated_by_fkey";

-- DropForeignKey
ALTER TABLE "testing_module_integrations" DROP CONSTRAINT "testing_module_integrations_created_by_fkey";

-- DropForeignKey
ALTER TABLE "testing_module_integrations" DROP CONSTRAINT "testing_module_integrations_district_id_fkey";

-- DropForeignKey
ALTER TABLE "testing_module_integrations" DROP CONSTRAINT "testing_module_integrations_state_id_fkey";

-- DropForeignKey
ALTER TABLE "testing_module_integrations" DROP CONSTRAINT "testing_module_integrations_updated_by_fkey";

-- DropForeignKey
ALTER TABLE "user_managements" DROP CONSTRAINT "user_managements_created_by_fkey";

-- DropForeignKey
ALTER TABLE "user_managements" DROP CONSTRAINT "user_managements_updated_by_fkey";

-- DropTable
DROP TABLE "payroll_managments";

-- DropTable
DROP TABLE "qa_all_inputs_rechecks";

-- DropTable
DROP TABLE "test_check1230s";

-- DropTable
DROP TABLE "testing_module_integrations";

-- DropTable
DROP TABLE "user_managements";

-- DropEnum
DROP TYPE "payroll_managment_status_enum";

-- DropEnum
DROP TYPE "qa_all_inputs_recheck_status_enum";

-- DropEnum
DROP TYPE "test_check1230_status_enum";

-- DropEnum
DROP TYPE "testing_module_integration_status_enum";

-- DropEnum
DROP TYPE "user_management_status_enum";
