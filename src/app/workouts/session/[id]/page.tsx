import { notFound } from "next/navigation";
import { getActiveSession } from "@/actions/workouts";
import WorkoutSessionClient from "@/components/WorkoutSessionClient";

export default async function WorkoutSessionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getActiveSession(Number(id));
  if (!session) notFound();

  return <WorkoutSessionClient session={session} />;
}
