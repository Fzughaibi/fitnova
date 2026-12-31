"use client";

import { useI18n, interpolate } from "@/components/I18nProvider";

export interface DayStripDay {
  date: string; // YYYY-MM-DD
  calories: number;
}

const R = 15;
const CIRC = 2 * Math.PI * R;

/** A row of the last seven days, each a ring that fills as that day's calories approach the
 * goal. Tapping a day jumps the diary to it. */
export default function DayStrip({
  days,
  goal,
  selected,
  today,
  onSelect,
}: {
  days: DayStripDay[];
  goal: number | null;
  selected: string;
  today: string;
  onSelect: (date: string) => void;
}) {
  const { dict, locale } = useI18n();
  const letterFmt = new Intl.DateTimeFormat(locale, { weekday: "narrow", timeZone: "UTC" });
  const longFmt = new Intl.DateTimeFormat(locale, { weekday: "long", month: "short", day: "numeric", timeZone: "UTC" });

  return (
    <div className="fd-daystrip" role="tablist">
      {days.map((d) => {
        const asDate = new Date(`${d.date}T00:00:00Z`);
        const ratio = goal ? Math.min(d.calories / goal, 1) : d.calories > 0 ? 1 : 0;
        const over = goal ? d.calories > goal : false;
        const isSelected = d.date === selected;
        const label = goal
          ? interpolate(dict.food.dayRingLabel, { day: longFmt.format(asDate), kcal: d.calories, goal })
          : interpolate(dict.food.dayRingLabelNoGoal, { day: longFmt.format(asDate), kcal: d.calories });
        return (
          <button
            key={d.date}
            type="button"
            role="tab"
            aria-selected={isSelected}
            aria-label={label}
            title={label}
            className={`fd-day${isSelected ? " is-selected" : ""}${d.date === today ? " is-today" : ""}`}
            onClick={() => onSelect(d.date)}
          >
            <span className="fd-day-letter">{letterFmt.format(asDate)}</span>
            <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true">
              <circle cx="18" cy="18" r={R} className="fd-day-track" />
              {ratio > 0 && (
                <circle
                  cx="18"
                  cy="18"
                  r={R}
                  className={`fd-day-fill${over ? " is-over" : ""}`}
                  strokeDasharray={`${ratio * CIRC} ${CIRC}`}
                  transform="rotate(-90 18 18)"
                />
              )}
            </svg>
          </button>
        );
      })}
    </div>
  );
}
