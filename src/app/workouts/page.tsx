import Link from "next/link";
import { listPlans, listActiveSessions, getWeeklySnapshot, getLastWorkout } from "@/actions/workouts";
import { getCurrentUser } from "@/lib/auth/session";
import { getLocale } from "@/i18n/getLocale";
import { getDictionary } from "@/i18n/getDictionary";
import { interpolate } from "@/i18n/interpolate";
import { StartWorkoutButton } from "@/components/WorkoutDetailActions";
import { formatDuration, formatKg, initials, muscleTint, relativeTime, tileColor } from "@/lib/workoutFormat";
import { PlayIcon, PlusIcon, FlameIcon, ChevronIcon } from "@/components/workout/icons";
import type { WorkoutCategory } from "@prisma/client";

const TAB_KEYS: WorkoutCategory[] = ["GYM", "HOME", "CARDIO"];

function Delta({ now, before, format }: { now: number; before: number; format: (n: number) => string }) {
  const diff = now - before;
  const dir = diff > 0 ? "up" : diff < 0 ? "down" : "flat";
  return (
    <span className={`wk-delta wk-delta--${dir}`}>
      <span aria-hidden="true">{dir === "down" ? "▼" : "▲"}</span> {format(Math.abs(diff))}
    </span>
  );
}

export default async function WorkoutsPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const user = await getCurrentUser();
  const locale = await getLocale();
  const dict = getDictionary(locale);
  const t = dict.workouts;
  const { type: typeParam } = await searchParams;
  const type = (TAB_KEYS.find((k) => k === typeParam) ?? "GYM") as WorkoutCategory;

  const [plans, activeSessions, snapshot, lastWorkout] = await Promise.all([
    listPlans(type),
    user ? listActiveSessions() : Promise.resolve([]),
    user ? getWeeklySnapshot() : Promise.resolve(null),
    user ? getLastWorkout() : Promise.resolve(null),
  ]);

  const [before, after] = t.visitorBannerText.split("{registerLink}");
  const [setsBefore, setsAfter = ""] = t.setsTimes.split("{name}");
  const kg = (n: number) => formatKg(n, locale);
  const dur = (n: number) => formatDuration(n, locale);

  return (
    <div className="wk">
      {!user && (
        <div className="wk-card wk-banner">
          <span className="wk-eyebrow">{t.visitorBannerTag}</span>
          <p>
            {before}
            <Link href="/register">{t.createAccountLink}</Link>
            {after}
          </p>
        </div>
      )}

      {snapshot && (
        <section className="wk-section" aria-labelledby="wk-snapshot">
          <div className="wk-section-head">
            <h2 id="wk-snapshot">{t.weeklySnapshot}</h2>
            <span className="wk-muted">{t.last7Days}</span>
          </div>
          <div className="wk-snapshot">
            <div className="wk-streak">
              <FlameIcon />
              <span className="wk-streak-num">{snapshot.streakWeeks}</span>
              <span className="wk-streak-label">{t.streakWeeks}</span>
            </div>
            <div className="wk-stat">
              <span className="wk-stat-value">{snapshot.workouts}</span>
              <span className="wk-stat-label">{t.statWorkouts}</span>
              <Delta now={snapshot.workouts} before={snapshot.prev.workouts} format={String} />
            </div>
            <div className="wk-stat">
              <span className="wk-stat-value">{dur(snapshot.minutes)}</span>
              <span className="wk-stat-label">{t.statDuration}</span>
              <Delta now={snapshot.minutes} before={snapshot.prev.minutes} format={dur} />
            </div>
            <div className="wk-stat">
              <span className="wk-stat-value">{kg(snapshot.volumeKg)}</span>
              <span className="wk-stat-label">{t.statVolume}</span>
              <Delta now={snapshot.volumeKg} before={snapshot.prev.volumeKg} format={kg} />
            </div>
          </div>
        </section>
      )}

      {activeSessions.map((s) => (
        <Link href={`/workouts/session/${s.id}`} className="wk-card wk-resume" key={s.id}>
          <span className="wk-live-dot" aria-hidden="true" />
          <span className="wk-resume-text">
            <span className="wk-eyebrow">{t.inProgress}</span>
            <strong>{s.workoutPlan?.name ?? dict.session.emptyWorkout}</strong>
          </span>
          <span className="wk-resume-cta">
            {t.resume} <ChevronIcon />
          </span>
        </Link>
      ))}

      {lastWorkout && (
        <section className="wk-section" aria-labelledby="wk-last">
          <div className="wk-section-head">
            <h2 id="wk-last">{t.lastWorkout}</h2>
            <span className="wk-muted">
              {new Date(lastWorkout.completedAt!).toLocaleDateString(locale, { month: "long", day: "numeric" })}
            </span>
          </div>
          <Link
            href={lastWorkout.workoutPlanId ? `/workouts/${lastWorkout.workoutPlanId}` : `/workouts/session/${lastWorkout.id}`}
            className="wk-card wk-feed"
          >
            <h3>{lastWorkout.workoutPlan?.name ?? dict.session.emptyWorkout}</h3>
            <div className="wk-feed-stats">
              <div>
                <span className="wk-stat-label">{t.statDuration}</span>
                <span className="wk-feed-num">{dur(lastWorkout.durationMinutes ?? 0)}</span>
              </div>
              <div>
                <span className="wk-stat-label">{t.statVolume}</span>
                <span className="wk-feed-num">{kg(lastWorkout.volumeKg)}</span>
              </div>
            </div>
            <ul className="wk-feed-exercises">
              {lastWorkout.exercises.slice(0, 6).map((e) => (
                <li key={e.id}>
                  <span className="wk-thumb wk-thumb--sm" style={muscleTint(e.exercise.muscleGroup)} aria-hidden="true">
                    {initials(e.exercise.name)}
                  </span>
                  <span>
                    {/* <bdi> keeps an English exercise name in one piece inside Arabic text. */}
                    {interpolate(setsBefore, { count: e.sets.filter((s) => s.completed).length })}
                    <bdi>{e.exercise.name}</bdi>
                    {interpolate(setsAfter, { count: e.sets.filter((s) => s.completed).length })}
                  </span>
                </li>
              ))}
            </ul>
            {lastWorkout.exercises.length > 6 && (
              <p className="wk-muted">{interpolate(t.moreExercises, { count: lastWorkout.exercises.length - 6 })}</p>
            )}
          </Link>
        </section>
      )}

      <section className="wk-section" aria-labelledby="wk-routines">
        <div className="wk-section-head">
          <h2 id="wk-routines">{user ? t.yourRoutines : t.exploreRoutines}</h2>
        </div>
        <nav className="wk-pills" aria-label={t.title}>
          {TAB_KEYS.map((k) => (
            <Link key={k} href={`/workouts?type=${k}`} className={type === k ? "active" : ""} aria-current={type === k ? "page" : undefined}>
              {dict.workoutTypes[k]}
            </Link>
          ))}
        </nav>

        <ul className="wk-list">
          <li>
            <Link href={user ? "/workouts/new" : "/register"} className="wk-row">
              <span className="wk-tile wk-tile--ghost" aria-hidden="true">
                <PlusIcon />
              </span>
              <span className="wk-row-text">
                <span className="wk-row-title">{t.createOwn.replace(/^\+\s*/, "")}</span>
              </span>
            </Link>
          </li>

          {type === "CARDIO" && (
            <li>
              <Link href={user ? "/workouts/cardio" : "/login"} className="wk-row">
                <span className="wk-tile" style={{ background: "#e9805d" }} aria-hidden="true">
                  <PlayIcon />
                </span>
                <span className="wk-row-text">
                  <span className="wk-row-title">{t.logCardioSession}</span>
                  <span className="wk-row-sub">{t.trackCardioText}</span>
                </span>
              </Link>
            </li>
          )}

          {plans.map((plan) => (
            <li key={plan.id} className="wk-row">
              <Link href={`/workouts/${plan.id}`} className="wk-row-link">
                <span className="wk-tile" style={{ background: tileColor(plan.id) }} aria-hidden="true">
                  {initials(plan.name)}
                </span>
                <span className="wk-row-text">
                  <span className="wk-row-title">{plan.name}</span>
                  <span className="wk-row-sub">
                    {interpolate(t.exerciseCount, { count: plan.exercises.length })}
                    {" · "}
                    {plan.lastUsedAt ? relativeTime(new Date(plan.lastUsedAt), locale) : plan.createdByUserId === user?.id ? t.neverUsed : dict.workoutTypes[plan.type]}
                  </span>
                </span>
              </Link>
              {user && (
                <StartWorkoutButton
                  planId={plan.id}
                  className="wk-play"
                  ariaLabel={interpolate(t.playRoutine, { name: plan.name })}
                >
                  <PlayIcon />
                </StartWorkoutButton>
              )}
            </li>
          ))}
        </ul>
        {plans.length === 0 && <p className="wk-muted">{t.noPlans}</p>}
      </section>

      {user && (
        <div className="wk-fab-wrap">
          <StartWorkoutButton planId={null} label={t.startNewWorkout} pendingLabel={t.starting} className="wk-fab">
            <PlayIcon />
            <span>{t.startNewWorkout}</span>
          </StartWorkoutButton>
        </div>
      )}
    </div>
  );
}
