-- CreateEnum
CREATE TYPE "product_status_enum" AS ENUM ('active', 'inactive');

-- CreateTable
CREATE TABLE "product_masters" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "code" VARCHAR(50) NOT NULL,
    "description" TEXT,
    "status" "product_status_enum" NOT NULL DEFAULT 'active',
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "product_masters_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "product_masters_code_key" ON "product_masters"("code");

-- CreateIndex
CREATE INDEX "product_masters_status_idx" ON "product_masters"("status");

-- AddForeignKey
ALTER TABLE "product_masters" ADD CONSTRAINT "product_masters_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "user_master"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_masters" ADD CONSTRAINT "product_masters_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "user_master"("id") ON DELETE SET NULL ON UPDATE CASCADE;
