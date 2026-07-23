import Link from "next/link";
import { requireUser } from "@/lib/auth/session";
import {
  getWeightTrend,
  getWorkoutVolumeTrend,
  getProteinConsistency,
  getHabitScore,
  getGoalCompletion,
  getReport,
} from "@/actions/progress";
import { getLatestHealthMetrics } from "@/actions/health";
import { WeightTrendChart, VolumeTrendChart } from "@/components/ProgressCharts";
import WeightLogForm from "@/components/WeightLogForm";
import { getLocale } from "@/i18n/getLocale";
import { getDictionary } from "@/i18n/getDictionary";
import { interpolate } from "@/i18n/interpolate";

/** Strict 3-color semantic scale — same thresholds everywhere a % metric is evaluated. */
function scoreClass(pct: number): string {
  if (pct >= 70) return "is-good";
  if (pct >= 40) return "is-warning";
  return "is-bad";
}

function scoreColor(pct: number): string {
  if (pct >= 70) return "var(--success)";
  if (pct >= 40) return "var(--warning)";
  return "var(--danger)";
}

export default async function ProgressPage() {
  await requireUser();
  const locale = await getLocale();
  const dict = getDictionary(locale);

  const [weightTrend, volumeTrend, protein, habit, goalCompletion, weeklyReport, health] = await Promise.all([
    getWeightTrend(30),
    getWorkoutVolumeTrend(30),
    getProteinConsistency(30),
    getHabitScore(30),
    getGoalCompletion(30),
    getReport("week", 8),
    getLatestHealthMetrics(),
  ]);

  const caloriesBurned =
    (health.ACTIVE_CALORIES?.value ?? 0) + (health.RESTING_CALORIES?.value ?? 0) || null;
  const sleepMinutes = health.SLEEP_MINUTES?.value ?? null;
  const lastSyncedDate = [health.HEART_RATE, health.ACTIVE_CALORIES, health.RESTING_CALORIES, health.SLEEP_MINUTES, health.STEPS]
    .filter((m): m is { value: number; date: Date } => m != null)
    .sort((a, b) => b.date.getTime() - a.date.getTime())[0]?.date ?? null;
  const hasHealthData = lastSyncedDate != null;

  return (
    <div>
      <h1>{dict.progress.title}</h1>
      <p>{dict.progress.intro}</p>

      <div className="stat-row">
        <div className={`stat-tile ${scoreClass(habit.score)}`}>
          <div className="stat-label">{dict.progress.habitScore}</div>
          <div className="stat-value" style={{ color: scoreColor(habit.score) }}>
            {habit.score}%
          </div>
          <div className="stat-label">
            {interpolate(dict.progress.activeDaysLine, { active: habit.activeDays, total: habit.days })}
          </div>
        </div>
        <div className={`stat-tile ${scoreClass(protein.consistencyPct)}`}>
          <div className="stat-label">{dict.progress.proteinConsistency}</div>
          <div className="stat-value" style={{ color: scoreColor(protein.consistencyPct) }}>
            {protein.consistencyPct}%
          </div>
          <div className="stat-label">
            {interpolate(dict.progress.proteinLine, {
              hit: protein.daysHittingTarget,
              logged: protein.daysLogged,
              target: protein.targetProteinG,
            })}
          </div>
        </div>
        <div className={`stat-tile ${goalCompletion.hasGoal ? scoreClass(goalCompletion.completionPct) : ""}`}>
          <div className="stat-label">{dict.progress.calorieGoalCompletion}</div>
          <div
            className="stat-value"
            style={goalCompletion.hasGoal ? { color: scoreColor(goalCompletion.completionPct) } : undefined}
          >
            {goalCompletion.hasGoal ? `${goalCompletion.completionPct}%` : "—"}
          </div>
          <div className="stat-label">
            {goalCompletion.hasGoal
              ? interpolate(dict.progress.goalCompletionLine, {
                  within: goalCompletion.daysWithinTarget,
                  logged: goalCompletion.daysLogged,
                  target: goalCompletion.target,
                })
              : dict.progress.noGoalPrompt}
          </div>
        </div>
      </div>

      <div className="card">
        <span className="tag">{dict.progress.weightTag}</span>
        <h3>{dict.progress.weightTrend}</h3>
        <WeightTrendChart data={weightTrend} />
        <div style={{ marginTop: 12 }}>
          <WeightLogForm />
        </div>
      </div>

      <div className="card">
        <span className="tag">{dict.health.tag}</span>
        <h3>{dict.health.title}</h3>
        {hasHealthData ? (
          <>
            <div className="stat-row">
              <div className="stat-tile">
                <div className="stat-label">{dict.health.heartRate}</div>
                <div className="stat-value">
                  {health.HEART_RATE ? interpolate(dict.health.bpm, { value: Math.round(health.HEART_RATE.value) }) : "—"}
                </div>
              </div>
              <div className="stat-tile">
                <div className="stat-label">{dict.health.caloriesBurned}</div>
                <div className="stat-value">
                  {caloriesBurned ? interpolate(dict.health.kcal, { value: Math.round(caloriesBurned) }) : "—"}
                </div>
              </div>
              <div className="stat-tile">
                <div className="stat-label">{dict.health.sleep}</div>
                <div className="stat-value">
                  {sleepMinutes
                    ? interpolate(dict.health.hoursMinutes, {
                        h: Math.floor(sleepMinutes / 60),
                        m: Math.round(sleepMinutes % 60),
                      })
                    : "—"}
                </div>
              </div>
              <div className="stat-tile">
                <div className="stat-label">{dict.health.steps}</div>
                <div className="stat-value">{health.STEPS ? Math.round(health.STEPS.value).toLocaleString(locale) : "—"}</div>
              </div>
            </div>
            <p className="stat-label" style={{ marginTop: 8 }}>
              {interpolate(dict.health.lastSynced, { date: lastSyncedDate!.toLocaleDateString(locale) })}
            </p>
          </>
        ) : (
          <>
            <p className="stat-label">{dict.health.notConnected}</p>
            <Link href="/profile" className="btn-secondary btn">
              {dict.health.setUpLink}
            </Link>
          </>
        )}
      </div>

      <div className="card">
        <span className="tag">{dict.progress.trainingTag}</span>
        <h3>{dict.progress.volumeTrend}</h3>
        <VolumeTrendChart data={volumeTrend} />
      </div>

      <div className="card">
        <span className="tag">{dict.progress.weeklyReportTag}</span>
        <h3>{dict.progress.last8Weeks}</h3>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                <th style={{ textAlign: "start", padding: "6px 8px" }}>{dict.progress.week}</th>
                <th style={{ textAlign: "end", padding: "6px 8px" }}>{dict.progress.calories}</th>
                <th style={{ textAlign: "end", padding: "6px 8px" }}>{dict.progress.proteinG}</th>
                <th style={{ textAlign: "end", padding: "6px 8px" }}>{dict.progress.workoutMin}</th>
                <th style={{ textAlign: "end", padding: "6px 8px" }}>{dict.progress.cardioMin}</th>
                <th style={{ textAlign: "end", padding: "6px 8px" }}>{dict.progress.avgWeightKg}</th>
              </tr>
            </thead>
            <tbody>
              {weeklyReport.map((row) => (
                <tr key={row.period} style={{ borderTop: "1px solid var(--border)" }}>
                  <td style={{ padding: "6px 8px" }}>{row.period}</td>
                  <td style={{ textAlign: "end", padding: "6px 8px" }}>{row.calories}</td>
                  <td style={{ textAlign: "end", padding: "6px 8px" }}>{row.protein}</td>
                  <td style={{ textAlign: "end", padding: "6px 8px" }}>{row.workoutMinutes}</td>
                  <td style={{ textAlign: "end", padding: "6px 8px" }}>{row.cardioMinutes}</td>
                  <td style={{ textAlign: "end", padding: "6px 8px" }}>{row.avgWeightKg ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ display: "flex", gap: 12, marginTop: 12 }}>
          <a className="btn-secondary btn" href="/api/reports/export?period=week&periods=8">
            {dict.progress.exportWeekly}
          </a>
          <a className="btn-secondary btn" href="/api/reports/export?period=month&periods=6">
            {dict.progress.exportMonthly}
          </a>
        </div>
      </div>
    </div>
  );
}
