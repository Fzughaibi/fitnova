import Link from "next/link";
import { notFound } from "next/navigation";
import { getPlan } from "@/actions/workouts";
import { getCurrentUser } from "@/lib/auth/session";
import { StartWorkoutButton, EditDeletePlanButtons, DuplicatePlanButton } from "@/components/WorkoutDetailActions";
import { getLocale } from "@/i18n/getLocale";
import { getDictionary } from "@/i18n/getDictionary";

function formatSet(s: { targetWeightKg: number | null; targetReps: number | null; targetDurationSeconds: number | null }): string {
  if (s.targetWeightKg && s.targetReps) return `${s.targetWeightKg}kg x ${s.targetReps}`;
  if (s.targetReps) return `${s.targetReps} reps`;
  if (s.targetDurationSeconds) return `${s.targetDurationSeconds}s`;
  return "—";
}

export default async function WorkoutDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  const locale = await getLocale();
  const dict = getDictionary(locale);
  const { id } = await params;
  const plan = await getPlan(Number(id));

  if (!plan) notFound();

  const isOwner = plan.createdByUserId === user?.id;
  const [loginBefore, loginAfter] = dict.workoutDetail.loginToLog.split("{loginLink}");

  return (
    <div>
      <Link href="/workouts" className="btn-secondary btn" style={{ display: "inline-block", marginBottom: 12 }}>
        {dict.workoutDetail.backToWorkouts}
      </Link>
      <div>
        <span className="tag">{isOwner ? dict.workouts.yours : dict.workoutTypes[plan.type]}</span>
      </div>
      <h1>{plan.name}</h1>
      <p>{plan.description}</p>

      {isOwner && <EditDeletePlanButtons planId={plan.id} />}
      {user && !isOwner && <DuplicatePlanButton planId={plan.id} />}

      <div className="card">
        {plan.exercises.map((pe) => (
          <div className="list-row" key={pe.id}>
            <div>
              <strong>{pe.exercise.name}</strong>
              <div>
                {pe.exercise.muscleGroup} · {pe.exercise.equipment}
              </div>
            </div>
            <div>{pe.sets.map(formatSet).join(" · ")}</div>
          </div>
        ))}
      </div>

      {user ? (
        <StartWorkoutButton planId={plan.id} />
      ) : (
        <p>
          {loginBefore}
          <Link href="/login">{dict.workoutDetail.loginLink}</Link>
          {loginAfter}
        </p>
      )}
    </div>
  );
}
