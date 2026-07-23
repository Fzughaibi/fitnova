-- CreateEnum
CREATE TYPE "HealthMetricType" AS ENUM ('HEART_RATE', 'ACTIVE_CALORIES', 'RESTING_CALORIES', 'SLEEP_MINUTES', 'STEPS');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "appleHealthToken" TEXT;

-- CreateTable
CREATE TABLE "HealthMetric" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "type" "HealthMetricType" NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "value" DOUBLE PRECISION NOT NULL,
    "raw" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HealthMetric_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "HealthMetric_userId_date_idx" ON "HealthMetric"("userId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "HealthMetric_userId_type_date_key" ON "HealthMetric"("userId", "type", "date");

-- CreateIndex
CREATE UNIQUE INDEX "User_appleHealthToken_key" ON "User"("appleHealthToken");

-- AddForeignKey
ALTER TABLE "HealthMetric" ADD CONSTRAINT "HealthMetric_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
