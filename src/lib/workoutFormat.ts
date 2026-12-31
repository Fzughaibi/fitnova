import type { CSSProperties } from "react";
import type { Locale } from "@/i18n/config";

const UNITS: Record<Locale, { h: string; m: string; kg: string }> = {
  en: { h: "h", m: "m", kg: "kg" },
  ar: { h: "س", m: "د", kg: "كغ" },
};

/** "1h 6m", "45m", "0h" (Arabic: "1س 6د") — compact like the snapshot row needs. */
export function formatDuration(minutes: number, locale: Locale): string {
  const u = UNITS[locale];
  if (minutes <= 0) return `0${u.h}`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}${u.m}`;
  return m === 0 ? `${h}${u.h}` : `${h}${u.h} ${m}${u.m}`;
}

export function formatKg(kg: number, locale: Locale): string {
  return `${Math.round(kg).toLocaleString(locale === "ar" ? "en" : locale)} ${UNITS[locale].kg}`;
}

/** "4 weeks ago", "yesterday" — in the user's language. */
export function relativeTime(date: Date, locale: Locale): string {
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto", style: "short" });
  const diffDays = Math.round((date.getTime() - Date.now()) / (24 * 60 * 60 * 1000));
  if (Math.abs(diffDays) < 7) return rtf.format(diffDays, "day");
  if (Math.abs(diffDays) < 30) return rtf.format(Math.round(diffDays / 7), "week");
  if (Math.abs(diffDays) < 365) return rtf.format(Math.round(diffDays / 30), "month");
  return rtf.format(Math.round(diffDays / 365), "year");
}

/** Two-letter badge text for a routine tile: "Push Day" → "PD", "Legs" → "Le". */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return Array.from(words[0]).slice(0, 2).join("");
  return (Array.from(words[0])[0] + Array.from(words[1])[0]).toUpperCase();
}

/** Muted tile colors, picked by id so a routine keeps its color everywhere. */
const TILE_COLORS = ["#4f7c8a", "#e9805d", "#5fb8b5", "#8d6cc9", "#c9a24a", "#5c8f5a", "#c86a8a", "#5a77c2"];

export function tileColor(id: number): string {
  return TILE_COLORS[Math.abs(id) % TILE_COLORS.length];
}

type PlanSet = { targetReps: number | null; targetDurationSeconds: number | null };

/** "8–10" style range of target reps (or seconds) across a template exercise's sets. */
export function targetRange(sets: PlanSet[]): { kind: "reps" | "seconds"; text: string } | null {
  const reps = sets.map((s) => s.targetReps).filter((r): r is number => !!r);
  if (reps.length > 0) {
    const lo = Math.min(...reps);
    const hi = Math.max(...reps);
    return { kind: "reps", text: lo === hi ? `${lo}` : `${lo}–${hi}` };
  }
  const secs = sets.map((s) => s.targetDurationSeconds).filter((r): r is number => !!r);
  if (secs.length > 0) {
    const lo = Math.min(...secs);
    const hi = Math.max(...secs);
    return { kind: "seconds", text: lo === hi ? `${lo}` : `${lo}–${hi}` };
  }
  return null;
}

/** Rough session length: each set ~45s of work plus its rest (90s when the template has none). */
export function estimateMinutes(exercises: Array<{ restSeconds: number | null; sets: unknown[] }>): number {
  let seconds = 0;
  for (const e of exercises) seconds += e.sets.length * (45 + (e.restSeconds ?? 90));
  return Math.max(5, Math.round(seconds / 60 / 5) * 5);
}

/** Thumbnail tint per muscle group, so a glance at the list shows what a workout hits. */
export function muscleTint(muscleGroup: string | null): CSSProperties | undefined {
  if (!muscleGroup) return undefined;
  let h = 0;
  for (const ch of muscleGroup.toLowerCase()) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return { "--wk-tint": TILE_COLORS[Math.abs(h) % TILE_COLORS.length] } as CSSProperties;
}
