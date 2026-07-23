"use client";

import { useState } from "react";
import { useI18n, interpolate } from "./I18nProvider";

const VB_W = 800;
const VB_H = 220;
const PLOT_TOP = 16;
const PLOT_BOTTOM = 170;
const BAR_RADIUS = 4;

interface DayPoint {
  date: string;
  calories: number;
}

function barPath(x: number, width: number, top: number, bottom: number): string {
  const r = Math.min(BAR_RADIUS, (bottom - top) / 2, width / 2);
  return `
    M ${x} ${bottom}
    L ${x} ${top + r}
    Q ${x} ${top} ${x + r} ${top}
    L ${x + width - r} ${top}
    Q ${x + width} ${top} ${x + width} ${top + r}
    L ${x + width} ${bottom}
    Z
  `;
}

function weekdayLabel(dateStr: string, locale: string): string {
  return new Date(`${dateStr}T00:00:00`).toLocaleDateString(locale, { weekday: "short" });
}

function fullDateLabel(dateStr: string, locale: string): string {
  return new Date(`${dateStr}T00:00:00`).toLocaleDateString(locale, { month: "short", day: "numeric" });
}

export default function CalorieHistoryChart({ days, goalTarget }: { days: DayPoint[]; goalTarget: number | null }) {
  const { dict, locale } = useI18n();
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const maxVal = Math.max(goalTarget ?? 0, ...days.map((d) => d.calories), 500) * 1.15;
  const slot = VB_W / days.length;
  const barWidth = Math.min(32, slot * 0.5);
  const plotHeight = PLOT_BOTTOM - PLOT_TOP;

  const bars = days.map((d, i) => {
    const height = (d.calories / maxVal) * plotHeight;
    const top = PLOT_BOTTOM - height;
    const x = i * slot + (slot - barWidth) / 2;
    return { ...d, x, top, centerX: x + barWidth / 2 };
  });

  const goalY = goalTarget ? PLOT_BOTTOM - (goalTarget / maxVal) * plotHeight : null;
  const active = activeIndex != null ? bars[activeIndex] : null;

  return (
    <div className="calorie-history">
      <div className="chart-wrap">
        <svg viewBox={`0 0 ${VB_W} ${VB_H}`} className="chart-svg" role="img" aria-label={dict.chart.ariaLabel}>
          {goalY != null && (
            <>
              <line x1={0} y1={goalY} x2={VB_W} y2={goalY} stroke="var(--text)" strokeOpacity="0.5" strokeWidth="2" strokeDasharray="6 6" />
              <text x={VB_W} y={goalY - 6} textAnchor="end" fontSize="13" fill="var(--text)" opacity="0.75">
                {interpolate(dict.chart.goalLabel, { kcal: goalTarget ?? 0 })}
              </text>
            </>
          )}

          {bars.map((bar, i) => (
            <g
              key={bar.date}
              tabIndex={0}
              role="img"
              aria-label={interpolate(dict.chart.barAriaLabel, { date: fullDateLabel(bar.date, locale), kcal: bar.calories })}
              onMouseEnter={() => setActiveIndex(i)}
              onMouseLeave={() => setActiveIndex(null)}
              onFocus={() => setActiveIndex(i)}
              onBlur={() => setActiveIndex(null)}
              style={{ cursor: "pointer" }}
            >
              <path
                d={barPath(bar.x, barWidth, bar.top, PLOT_BOTTOM)}
                fill="var(--chart-1)"
                fillOpacity={activeIndex === null || activeIndex === i ? 1 : 0.55}
                style={{ transition: "fill-opacity 150ms ease" }}
              />
              <text x={bar.centerX} y={PLOT_BOTTOM + 20} textAnchor="middle" fontSize="13" fill="var(--text)">
                {weekdayLabel(bar.date, locale)}
              </text>
            </g>
          ))}
        </svg>

        {active && (
          <div
            className="chart-tooltip"
            style={{
              left: `${(active.centerX / VB_W) * 100}%`,
              top: `${(active.top / VB_H) * 100}%`,
            }}
          >
            <strong>{interpolate(dict.chart.kcal, { kcal: active.calories })}</strong>
            <div>{fullDateLabel(active.date, locale)}</div>
          </div>
        )}
      </div>

      <div className="card" style={{ marginTop: 8 }}>
        {days.map((d) => (
          <div className="list-row" key={d.date}>
            <div>
              {fullDateLabel(d.date, locale)} ({weekdayLabel(d.date, locale)})
            </div>
            <div>
              {goalTarget
                ? interpolate(dict.chart.kcalGoal, { kcal: d.calories, goal: goalTarget })
                : interpolate(dict.chart.kcal, { kcal: d.calories })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
