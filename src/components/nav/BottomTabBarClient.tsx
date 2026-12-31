"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const icon = (d: ReactNode) => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d}
  </svg>
);

const ICONS = {
  home: icon(<path d="M4 10.5L12 4l8 6.5V20h-5v-6h-6v6H4z" />),
  food: icon(
    <>
      <path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10" />
      <path d="M17 21V3c-2 1.5-3 4-3 7v3h3" />
    </>
  ),
  workouts: icon(<path d="M6 7v10M9 5v14M15 5v14M18 7v10M9 12h6M3 10v4M21 10v4" />),
  coach: icon(<path d="M4 5h16v11H9l-5 4z" />),
  progress: icon(<path d="M5 20V12M10 20V6M15 20v-9M20 20V4" />),
};

export default function BottomTabBarClient({
  labels,
}: {
  labels: { home: string; food: string; workouts: string; coach: string; progress: string; aria: string };
}) {
  const pathname = usePathname();
  const tabs = [
    { href: "/", key: "home" as const },
    { href: "/food", key: "food" as const },
    { href: "/workouts", key: "workouts" as const },
    { href: "/coach", key: "coach" as const },
    { href: "/progress", key: "progress" as const },
  ];
  return (
    <nav className="tabbar" aria-label={labels.aria}>
      {tabs.map((t) => {
        const active = t.href === "/" ? pathname === "/" : pathname.startsWith(t.href);
        return (
          <Link key={t.href} href={t.href} className={active ? "tabbar-item is-active" : "tabbar-item"} aria-current={active ? "page" : undefined}>
            {ICONS[t.key]}
            <span>{labels[t.key]}</span>
          </Link>
        );
      })}
    </nav>
  );
}
