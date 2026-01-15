-- AlterTable
ALTER TABLE "users" ALTER COLUMN "trialEndsAt" SET DEFAULT now() + interval '7 days';

-- CreateTable
CREATE TABLE "app_unlock_sessions" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "restrictedAppId" TEXT NOT NULL,
    "exerciseId" INTEGER,
    "exerciseName" TEXT NOT NULL,
    "breathingDuration" INTEGER NOT NULL,
    "unlockedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "usageDuration" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "app_unlock_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "daily_stats" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "tasksCompleted" INTEGER NOT NULL DEFAULT 0,
    "tasksTotal" INTEGER NOT NULL DEFAULT 0,
    "appsBlocked" INTEGER NOT NULL DEFAULT 0,
    "breathingExercises" INTEGER NOT NULL DEFAULT 0,
    "totalBreathingTime" INTEGER NOT NULL DEFAULT 0,
    "totalFocusTime" INTEGER NOT NULL DEFAULT 0,
    "distractionCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "daily_stats_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "app_unlock_sessions_userId_isActive_idx" ON "app_unlock_sessions"("userId", "isActive");

-- CreateIndex
CREATE INDEX "app_unlock_sessions_userId_restrictedAppId_isActive_idx" ON "app_unlock_sessions"("userId", "restrictedAppId", "isActive");

-- CreateIndex
CREATE INDEX "app_unlock_sessions_expiresAt_idx" ON "app_unlock_sessions"("expiresAt");

-- CreateIndex
CREATE INDEX "daily_stats_userId_date_idx" ON "daily_stats"("userId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "daily_stats_userId_date_key" ON "daily_stats"("userId", "date");

-- AddForeignKey
ALTER TABLE "app_unlock_sessions" ADD CONSTRAINT "app_unlock_sessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "app_unlock_sessions" ADD CONSTRAINT "app_unlock_sessions_restrictedAppId_fkey" FOREIGN KEY ("restrictedAppId") REFERENCES "restricted_apps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "daily_stats" ADD CONSTRAINT "daily_stats_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
