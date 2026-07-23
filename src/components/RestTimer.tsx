"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "./I18nProvider";

// No push notifications / background-tab support — a plain on-screen countdown, which is the
// honest limit of a web page (no service worker, no OS-level timer). The tab has to stay open.
const RADIUS = 20;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function formatTime(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export default function RestTimer({ seconds, onDone }: { seconds: number; onDone: () => void }) {
  const { dict } = useI18n();
  // The parent remounts this component (via `key`) each time a new rest period starts, so
  // `remaining` only ever needs its initial value from `seconds` — no effect to resync it.
  const [remaining, setRemaining] = useState(seconds);
  const onDoneRef = useRef(onDone);

  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    if (remaining <= 0) {
      onDoneRef.current();
      return;
    }
    const id = setTimeout(() => setRemaining((r) => r - 1), 1000);
    return () => clearTimeout(id);
  }, [remaining]);

  const progress = seconds > 0 ? Math.max(0, remaining / seconds) : 0;

  return (
    <div className="card" style={{ display: "flex", alignItems: "center", gap: 16 }}>
      <div style={{ position: "relative", width: 48, height: 48, flexShrink: 0 }} dir="ltr">
        <svg width="48" height="48" viewBox="0 0 48 48" style={{ transform: "rotate(-90deg)" }}>
          <circle cx="24" cy="24" r={RADIUS} fill="none" stroke="var(--border)" strokeWidth="5" />
          <circle
            cx="24"
            cy="24"
            r={RADIUS}
            fill="none"
            stroke="var(--accent)"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={CIRCUMFERENCE * (1 - progress)}
            style={{ transition: "stroke-dashoffset 1s linear" }}
          />
        </svg>
      </div>
      <div style={{ flex: 1 }}>
        <div className="stat-label">{dict.session.rest}</div>
        <div className="stat-value" style={{ fontSize: "1.4rem" }}>
          {formatTime(remaining)}
        </div>
      </div>
      <button type="button" className="btn-secondary" onClick={() => setRemaining(0)}>
        {dict.session.skip}
      </button>
    </div>
  );
}
