"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";

export default function MobileNavMenu({ label, children }: { label: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [prevPathname, setPrevPathname] = useState(pathname);

  // Close whenever the route changes (link taps navigate away, not just toggle the menu) —
  // adjusted during render rather than an effect, per React's guidance for resetting state
  // when a prop-derived value changes.
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setOpen(false);
  }

  return (
    <>
      <button
        type="button"
        className="nav-hamburger"
        aria-label={label}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        {open ? "✕" : "☰"}
      </button>
      <div className={open ? "nav-links open" : "nav-links"}>{children}</div>
    </>
  );
}
