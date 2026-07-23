import type { Dictionary } from "@/i18n/getDictionary";

const SIZE = 132;
const STROKE = 12;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function FlagIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 21V4h13l-2.5 4L17 12H4" />
    </svg>
  );
}

function FoodIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 2v7a2 2 0 0 0 2 2v11M6 2v7M10 2v7M18 2c-2 1.5-2 4-2 6s0 4.5 2 6v9" />
    </svg>
  );
}

function FlameIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8.5 14.5A4.5 4.5 0 0 0 13 19a4.5 4.5 0 0 0 4.5-4.5c0-3.5-3-4.5-3-8 0-1.5.5-3 1.5-4-3 1-6 4-6 8 0 1 .3 2 .8 2.8-.7-.3-1.3-.8-1.8-1.3-.3.9-.5 1.9-.5 3z" />
    </svg>
  );
}

interface CalorieRingProps {
  dict: Dictionary;
  goalTarget: number | null;
  consumed: number;
  exercise: number;
  remaining: number | null;
}

export default function CalorieRing({ dict, goalTarget, consumed, exercise, remaining }: CalorieRingProps) {
  const fraction = goalTarget ? Math.min(consumed / goalTarget, 1) : 0;
  const overBudget = remaining != null && remaining < 0;
  const offset = CIRCUMFERENCE * (1 - fraction);

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 24, flexWrap: "wrap" }}>
      <div style={{ position: "relative", width: SIZE, height: SIZE, flexShrink: 0 }} dir="ltr">
        <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} style={{ transform: "rotate(-90deg)" }}>
          <circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} fill="none" stroke="var(--border)" strokeWidth={STROKE} />
          {goalTarget != null && (
            <circle
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={RADIUS}
              fill="none"
              stroke={overBudget ? "var(--danger)" : "var(--success)"}
              strokeWidth={STROKE}
              strokeLinecap="round"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={offset}
              style={{ transition: "stroke-dashoffset 400ms ease" }}
            />
          )}
        </svg>
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
          }}
        >
          <div
            className="stat-value stat-value--hero"
            style={{ color: overBudget ? "var(--danger)" : "var(--text-h)" }}
          >
            {remaining != null ? Math.abs(remaining) : "—"}
          </div>
          <div className="stat-label" style={{ fontSize: "0.75rem" }}>
            {overBudget ? dict.calorieRing.overBudget : dict.calorieRing.remaining}
          </div>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 10, flex: 1, minWidth: 160 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ color: "var(--text-muted)" }}>
            <FlagIcon />
          </span>
          <span className="stat-label" style={{ flex: 1 }}>
            {dict.calorieRing.baseGoal}
          </span>
          <strong>{goalTarget ?? "—"}</strong>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ color: "var(--chart-1)" }}>
            <FoodIcon />
          </span>
          <span className="stat-label" style={{ flex: 1 }}>
            {dict.calorieRing.food}
          </span>
          <strong>{consumed}</strong>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ color: "var(--success)" }}>
            <FlameIcon />
          </span>
          <span className="stat-label" style={{ flex: 1 }}>
            {dict.calorieRing.exercise}
          </span>
          <strong>{exercise}</strong>
        </div>
      </div>
    </div>
  );
}
