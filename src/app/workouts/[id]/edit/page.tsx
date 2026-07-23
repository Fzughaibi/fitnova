import { redirect, notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { getPlan } from "@/actions/workouts";
import WorkoutFormClient from "@/components/WorkoutFormClient";

export default async function EditWorkoutPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const plan = await getPlan(Number(id));

  if (!plan) notFound();
  if (plan.createdByUserId !== user.id) redirect(`/workouts/${id}`);

  return (
    <WorkoutFormClient
      initial={{
        id: plan.id,
        name: plan.name,
        type: plan.type,
        description: plan.description,
        items: plan.exercises.map((pe) => ({
          exerciseId: pe.exerciseId,
          name: pe.exercise.name,
          restSeconds: pe.restSeconds?.toString() ?? "",
          sets: pe.sets.map((s) => ({
            targetWeightKg: s.targetWeightKg?.toString() ?? "",
            targetReps: s.targetReps?.toString() ?? "",
            targetDurationSeconds: s.targetDurationSeconds?.toString() ?? "",
          })),
        })),
      }}
    />
  );
}
