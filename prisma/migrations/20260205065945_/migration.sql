/*
  Warnings:

  - A unique constraint covering the columns `[userId,platform]` on the table `app_permissions` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "users" ALTER COLUMN "trialEndsAt" SET DEFAULT now() + interval '7 days';

-- CreateIndex
CREATE INDEX "app_permissions_platform_idx" ON "app_permissions"("platform");

-- CreateIndex
CREATE UNIQUE INDEX "app_permissions_userId_platform_key" ON "app_permissions"("userId", "platform");
