import Link from "next/link";
import { notFound } from "next/navigation";
import { getPlan } from "@/actions/workouts";
import { getCurrentUser } from "@/lib/auth/session";
import { StartWorkoutButton, EditDeletePlanButtons, DuplicatePlanButton } from "@/components/WorkoutDetailActions";
import { getLocale } from "@/i18n/getLocale";
import { getDictionary } from "@/i18n/getDictionary";
import { interpolate } from "@/i18n/interpolate";
import { estimateMinutes, initials, muscleTint, targetRange, tileColor } from "@/lib/workoutFormat";
import { BackIcon, DotsIcon } from "@/components/workout/icons";

export default async function WorkoutDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  const locale = await getLocale();
  const dict = getDictionary(locale);
  const d = dict.workoutDetail;
  const { id } = await params;
  const plan = await getPlan(Number(id));

  if (!plan) notFound();

  const isOwner = plan.createdByUserId === user?.id;
  const [loginBefore, loginAfter] = d.loginToLog.split("{loginLink}");
  const totalSets = plan.exercises.reduce((n, pe) => n + pe.sets.length, 0);

  return (
    <div className="wk wk-detail">
      <div className="wk-topbar">
        <Link href="/workouts" className="wk-round-btn" aria-label={d.back}>
          <BackIcon />
        </Link>
        {user && (
          <details className="wk-menu">
            <summary className="wk-round-btn" aria-label={d.moreActions}>
              <DotsIcon />
            </summary>
            <div className="wk-menu-panel">
              {isOwner ? <EditDeletePlanButtons planId={plan.id} /> : <DuplicatePlanButton planId={plan.id} />}
            </div>
          </details>
        )}
      </div>

      <div className="wk-hero">
        <span className="wk-tile wk-tile--lg" style={{ background: tileColor(plan.id) }} aria-hidden="true">
          {initials(plan.name)}
        </span>
        <span className="wk-eyebrow">{isOwner ? dict.workouts.yours : dict.workoutTypes[plan.type]}</span>
        <h1>{plan.name}</h1>
        {plan.description && <p className="wk-muted">{plan.description}</p>}
      </div>

      <dl className="wk-statbar">
        <div>
          <dt>{d.exercises}</dt>
          <dd>{plan.exercises.length}</dd>
        </div>
        <div>
          <dt>{d.sets}</dt>
          <dd>{totalSets}</dd>
        </div>
        <div>
          <dt>{d.duration}</dt>
          <dd>{interpolate(d.approxMinutes, { count: estimateMinutes(plan.exercises) })}</dd>
        </div>
      </dl>

      <ul className="wk-list">
        {plan.exercises.map((pe) => {
          const range = targetRange(pe.sets);
          const setsText = pe.sets.length === 1 ? d.oneSet : interpolate(d.setsSummary, { count: pe.sets.length });
          const rangeText = range
            ? range.kind === "reps"
              ? interpolate(d.repsSummary, { reps: range.text })
              : interpolate(d.secondsSummary, { seconds: range.text })
            : null;
          return (
            <li className="wk-row" key={pe.id}>
              <span className="wk-thumb" style={muscleTint(pe.exercise.muscleGroup)} aria-hidden="true">
                {initials(pe.exercise.name)}
              </span>
              <span className="wk-row-text">
                <span className="wk-row-title">{pe.exercise.name}</span>
                <span className="wk-row-sub">
                  {setsText}
                  {rangeText && <> · {rangeText}</>}
                </span>
                {(pe.exercise.muscleGroup || pe.exercise.equipment) && (
                  <span className="wk-row-meta">
                    {[pe.exercise.muscleGroup, pe.exercise.equipment].filter(Boolean).join(" · ")}
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ul>

      <div className="wk-sticky-cta">
        {user ? (
          <StartWorkoutButton planId={plan.id} label={dict.workouts.startThisWorkout} className="wk-cta" />
        ) : (
          <p className="wk-muted">
            {loginBefore}
            <Link href="/login">{d.loginLink}</Link>
            {loginAfter}
          </p>
        )}
      </div>
    </div>
  );
}
