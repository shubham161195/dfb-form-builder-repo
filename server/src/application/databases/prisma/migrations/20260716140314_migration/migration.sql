-- CreateEnum
CREATE TYPE "notification_channel_enum" AS ENUM ('email', 'sms');

-- CreateEnum
CREATE TYPE "notification_status_enum" AS ENUM ('pending', 'sent', 'failed');

-- CreateTable
CREATE TABLE "notification_logs" (
    "id" SERIAL NOT NULL,
    "channel" "notification_channel_enum" NOT NULL,
    "recipient" VARCHAR(255) NOT NULL,
    "cc" TEXT,
    "bcc" TEXT,
    "subject" VARCHAR(998),
    "template" VARCHAR(255) NOT NULL,
    "status" "notification_status_enum" NOT NULL DEFAULT 'pending',
    "provider_ref" VARCHAR(255),
    "error_message" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "notification_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "notification_logs_channel_idx" ON "notification_logs"("channel");

-- CreateIndex
CREATE INDEX "notification_logs_status_idx" ON "notification_logs"("status");

-- CreateIndex
CREATE INDEX "notification_logs_recipient_idx" ON "notification_logs"("recipient");
