import { requireUser } from "@/lib/auth/session";
import WorkoutFormClient from "@/components/WorkoutFormClient";

export default async function NewWorkoutPage() {
  await requireUser();
  return <WorkoutFormClient />;
}
