// Small inline icon set for the food diary — stroke icons that inherit currentColor, so they
// pick up the accent/text color of whatever they sit in.
import type { SVGProps } from "react";

function Svg(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    />
  );
}

export const IconPlus = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="M12 5v14M5 12h14" />
  </Svg>
);

export const IconClose = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Svg>
);

export const IconCheck = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Svg>
);

export const IconSearch = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="M16 16l4 4" />
  </Svg>
);

export const IconChevronDown = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="M7 10l5 5 5-5" />
  </Svg>
);

export const IconChevronEnd = (p: SVGProps<SVGSVGElement>) => (
  <Svg className="fd-flip-rtl" {...p}>
    <path d="M10 6l6 6-6 6" />
  </Svg>
);

export const IconBarcode = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3" />
    <path d="M8 9v6M11 9v6M14 9v6M16.5 9v6" />
  </Svg>
);

export const IconCamera = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3" />
    <circle cx="12" cy="12.5" r="3.5" />
    <path d="M10 7.5h4" />
  </Svg>
);

export const IconEdit = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="M4 20h4L19 9l-4-4L4 16v4z" />
    <path d="M13.5 6.5l4 4" />
  </Svg>
);

export const IconScale = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <rect x="4" y="4" width="16" height="16" rx="4" />
    <path d="M9 9.5a4 4 0 0 1 6 0l-2 2.5h-2z" />
  </Svg>
);

export const IconFlame = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5.3 1.5 1 2.5 2 3 0-3 .5-5.5 1-8.5z" />
  </Svg>
);

export const IconDumbbell = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="M6 7v10M9 5v14M15 5v14M18 7v10M9 12h6M3 10v4M21 10v4" />
  </Svg>
);

// Meal icons
export const IconBreakfast = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V9z" />
    <path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16" />
    <path d="M8 3.5c-.6.8-.6 1.7 0 2.5M12 3.5c-.6.8-.6 1.7 0 2.5" />
  </Svg>
);

export const IconLunch = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="M4 11a8 6 0 0 1 16 0z" />
    <path d="M3.5 14.5h17" />
    <path d="M4.5 17.5h15a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2z" />
  </Svg>
);

export const IconDinner = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <circle cx="12" cy="12.5" r="6.5" />
    <circle cx="12" cy="12.5" r="3" />
    <path d="M3 4v5M3 9v11M21 4c-1.2 1-1.5 3-1.5 5H21M21 9v11" />
  </Svg>
);

export const IconSnack = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="M12 7c-3-2-7 0-7 4.5S8 20 10 20c1 0 1.2-.5 2-.5s1 .5 2 .5c2 0 5-4 5-8.5S15 5 12 7z" />
    <path d="M12 7c0-2 1-3.5 2.5-4" />
  </Svg>
);
