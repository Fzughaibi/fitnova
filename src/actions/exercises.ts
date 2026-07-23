"use server";

import type { WorkoutCategory } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function listExercises(category?: WorkoutCategory) {
  const where = category ? { category } : {};
  return prisma.exercise.findMany({ where, orderBy: { name: "asc" } });
}
