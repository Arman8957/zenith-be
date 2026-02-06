/*
  Warnings:

  - You are about to drop the column `permissions` on the `users` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "PermissionPlatform" AS ENUM ('ANDROID', 'IOS');

-- AlterTable
ALTER TABLE "users" DROP COLUMN "permissions",
ALTER COLUMN "trialEndsAt" SET DEFAULT now() + interval '7 days';

-- CreateTable
CREATE TABLE "app_permissions" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "platform" "PermissionPlatform" NOT NULL,
    "usageStats" BOOLEAN NOT NULL DEFAULT false,
    "accessibility" BOOLEAN NOT NULL DEFAULT false,
    "overlay" BOOLEAN NOT NULL DEFAULT false,
    "notificationListener" BOOLEAN NOT NULL DEFAULT false,
    "allGranted" BOOLEAN NOT NULL DEFAULT false,
    "lastUpdatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "app_permissions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "app_permissions_userId_idx" ON "app_permissions"("userId");

-- AddForeignKey
ALTER TABLE "app_permissions" ADD CONSTRAINT "app_permissions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
