/*
  Warnings:

  - You are about to drop the column `durationSeconds` on the `WorkoutPlanExercise` table. All the data in the column will be lost.
  - You are about to drop the column `reps` on the `WorkoutPlanExercise` table. All the data in the column will be lost.
  - You are about to drop the column `sets` on the `WorkoutPlanExercise` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "WorkoutLog" ADD COLUMN     "completedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "WorkoutPlanExercise" DROP COLUMN "durationSeconds",
DROP COLUMN "reps",
DROP COLUMN "sets",
ADD COLUMN     "restSeconds" INTEGER;

-- CreateTable
CREATE TABLE "WorkoutPlanSet" (
    "id" SERIAL NOT NULL,
    "workoutPlanExerciseId" INTEGER NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "targetWeightKg" DOUBLE PRECISION,
    "targetReps" INTEGER,
    "targetDurationSeconds" INTEGER,

    CONSTRAINT "WorkoutPlanSet_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorkoutLogExercise" (
    "id" SERIAL NOT NULL,
    "workoutLogId" INTEGER NOT NULL,
    "exerciseId" INTEGER NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "restSeconds" INTEGER,

    CONSTRAINT "WorkoutLogExercise_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorkoutLogSet" (
    "id" SERIAL NOT NULL,
    "workoutLogExerciseId" INTEGER NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "weightKg" DOUBLE PRECISION,
    "reps" INTEGER,
    "durationSeconds" INTEGER,
    "completed" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "WorkoutLogSet_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "WorkoutPlanSet_workoutPlanExerciseId_idx" ON "WorkoutPlanSet"("workoutPlanExerciseId");

-- CreateIndex
CREATE INDEX "WorkoutLogExercise_workoutLogId_idx" ON "WorkoutLogExercise"("workoutLogId");

-- CreateIndex
CREATE INDEX "WorkoutLogExercise_exerciseId_idx" ON "WorkoutLogExercise"("exerciseId");

-- CreateIndex
CREATE INDEX "WorkoutLogSet_workoutLogExerciseId_idx" ON "WorkoutLogSet"("workoutLogExerciseId");

-- AddForeignKey
ALTER TABLE "WorkoutPlanSet" ADD CONSTRAINT "WorkoutPlanSet_workoutPlanExerciseId_fkey" FOREIGN KEY ("workoutPlanExerciseId") REFERENCES "WorkoutPlanExercise"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkoutLogExercise" ADD CONSTRAINT "WorkoutLogExercise_workoutLogId_fkey" FOREIGN KEY ("workoutLogId") REFERENCES "WorkoutLog"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkoutLogExercise" ADD CONSTRAINT "WorkoutLogExercise_exerciseId_fkey" FOREIGN KEY ("exerciseId") REFERENCES "Exercise"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkoutLogSet" ADD CONSTRAINT "WorkoutLogSet_workoutLogExerciseId_fkey" FOREIGN KEY ("workoutLogExerciseId") REFERENCES "WorkoutLogExercise"("id") ON DELETE CASCADE ON UPDATE CASCADE;
