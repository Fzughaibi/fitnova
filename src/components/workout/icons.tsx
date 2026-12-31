// Small inline icons for the workout screens. Stroke icons use currentColor so they follow
// the surrounding text color in light and dark mode.

type P = { size?: number };

export function PlayIcon({ size = 16 }: P) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="wk-icon-play">
      <path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5Z" fill="currentColor" />
    </svg>
  );
}

export function PlusIcon({ size = 26 }: P) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function ChevronIcon({ size = 16 }: P) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="wk-icon-flip">
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}

export function BackIcon({ size = 22 }: P) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="wk-icon-flip">
      <path d="m15 6-6 6 6 6" />
    </svg>
  );
}

export function DotsIcon({ size = 22 }: P) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <circle cx="5" cy="12" r="1.8" />
      <circle cx="12" cy="12" r="1.8" />
      <circle cx="19" cy="12" r="1.8" />
    </svg>
  );
}

export function FlameIcon({ size = 56 }: P) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="wk-flame">
      <path
        d="M12 2c.6 3.2-1.2 5-2.8 6.7C7.6 10.4 6 12.2 6 15a6 6 0 0 0 12 0c0-2.4-1-4.2-2.2-5.6-.2 1.3-.9 2.3-2 2.8.4-3.6-.6-7.6-1.8-10.2Z"
        fill="currentColor"
      />
    </svg>
  );
}
