import Link from "next/link";
import { listPlans, listActiveSessions } from "@/actions/workouts";
import { getCurrentUser } from "@/lib/auth/session";
import { getLocale } from "@/i18n/getLocale";
import { getDictionary } from "@/i18n/getDictionary";
import { interpolate } from "@/i18n/interpolate";
import { StartWorkoutButton } from "@/components/WorkoutDetailActions";
import type { WorkoutCategory } from "@prisma/client";

const TAB_KEYS: WorkoutCategory[] = ["GYM", "HOME", "CARDIO"];

export default async function WorkoutsPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const user = await getCurrentUser();
  const locale = await getLocale();
  const dict = getDictionary(locale);
  const { type: typeParam } = await searchParams;
  const type = (TAB_KEYS.find((t) => t === typeParam) ?? "GYM") as WorkoutCategory;

  const [plans, activeSessions] = await Promise.all([
    listPlans(type),
    user ? listActiveSessions() : Promise.resolve([]),
  ]);

  const [before, after] = dict.workouts.visitorBannerText.split("{registerLink}");

  return (
    <div>
      {!user && (
        <div className="card">
          <span className="tag">{dict.workouts.visitorBannerTag}</span>
          <p>
            {before}
            <Link href="/register">{dict.workouts.createAccountLink}</Link>
            {after}
          </p>
        </div>
      )}

      {user && (
        <>
          <h2>{dict.workouts.quickStart}</h2>
          <StartWorkoutButton
            planId={null}
            label={dict.workouts.startEmptyWorkout}
            pendingLabel={dict.workouts.starting}
            className="btn"
          />

          {activeSessions.length > 0 && (
            <div className="card-grid" style={{ marginTop: 16, marginBottom: 16 }}>
              {activeSessions.map((s) => (
                <Link href={`/workouts/session/${s.id}`} className="card" key={s.id}>
                  <span className="tag">{dict.workouts.continueWorkoutTag}</span>
                  <h3>{s.workoutPlan?.name ?? dict.session.emptyWorkout}</h3>
                  <p>{new Date(s.date).toLocaleString(locale)}</p>
                </Link>
              ))}
            </div>
          )}
        </>
      )}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 24 }}>
        <h1>{dict.workouts.title}</h1>
        <Link href={user ? "/workouts/new" : "/register"} className="btn">
          {dict.workouts.createOwn}
        </Link>
      </div>
      <div className="tabs">
        {TAB_KEYS.map((t) => (
          <Link key={t} href={`/workouts?type=${t}`} className={type === t ? "active" : ""}>
            {dict.workoutTypes[t]}
          </Link>
        ))}
      </div>

      {type === "CARDIO" && (
        <div className="card">
          <span className="tag">{dict.workouts.logSessionTag}</span>
          <h3>{dict.workouts.trackCardioTitle}</h3>
          <p>{dict.workouts.trackCardioText}</p>
          <Link href={user ? "/workouts/cardio" : "/login"} className="btn">
            {dict.workouts.logCardioSession}
          </Link>
        </div>
      )}

      {plans.length === 0 ? (
        <p>{dict.workouts.noPlans}</p>
      ) : (
        <div className="card-grid">
          {plans.map((plan) => (
            <Link href={`/workouts/${plan.id}`} className="card" key={plan.id}>
              <span className="tag">
                {plan.createdByUserId === user?.id ? dict.workouts.yours : dict.workoutTypes[plan.type]}
              </span>
              <h3>{plan.name}</h3>
              <p>{plan.description}</p>
              <p>{interpolate(dict.workouts.exerciseCount, { count: plan.exercises.length })}</p>
              {plan.lastUsedAt && (
                <p className="stat-label">
                  {interpolate(dict.workouts.lastUsed, { date: new Date(plan.lastUsedAt).toLocaleDateString(locale) })}
                </p>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
