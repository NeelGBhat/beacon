import type { SVGProps } from "react";

/** One drawn icon family: 24px grid, 1.6 stroke, round caps. Decorative unless labelled by the caller. */
const PATHS = {
  chevronRight: <path d="m9.5 6 6 6-6 6" />,
  chevronLeft: <path d="m14.5 6-6 6 6 6" />,
  chevronDown: <path d="m6 9.5 6 6 6-6" />,
  arrowUpRight: <path d="M7.5 16.5 16.5 7.5M9 7.5h7.5V15" />,
  arrowRight: <path d="M5 12h14M13 6l6 6-6 6" />,
  close: <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />,
  check: <path d="m5.5 12.5 4 4 9-9" />,
  // Destinations
  compose: (
    <>
      <circle cx="11" cy="11" r="6.25" />
      <path d="m15.6 15.6 3.9 3.9" />
    </>
  ),
  library: (
    <>
      <path d="M5 4.75h3.5v14.5H5zM10.5 4.75H14v14.5h-3.5z" />
      <path d="m16 6 3.3-.9 3 13.9-3.3.9z" transform="translate(-1.5 0)" />
    </>
  ),
  schedule: (
    <>
      <rect x="4" y="5.5" width="16" height="14" rx="3" />
      <path d="M8 3.5v4M16 3.5v4M4 10h16M12 13v3l2 1.25" />
    </>
  ),
  preferences: (
    <>
      <path d="M4 7.5h9M17 7.5h3M4 16.5h3M11 16.5h9" />
      <circle cx="15" cy="7.5" r="2" />
      <circle cx="9" cy="16.5" r="2" />
    </>
  ),
  copy: (
    <>
      <rect x="8.5" y="8.5" width="11" height="11" rx="2.5" />
      <path d="M15.5 8.5V6.75A2.25 2.25 0 0 0 13.25 4.5h-6.5A2.25 2.25 0 0 0 4.5 6.75v6.5a2.25 2.25 0 0 0 2.25 2.25H8.5" />
    </>
  ),
  print: (
    <>
      <path d="M7 9V4.5h10V9" />
      <rect x="4" y="9" width="16" height="7.5" rx="2.5" />
      <path d="M7 14h10v5.5H7z" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6.25" />
      <path d="m15.6 15.6 3.9 3.9" />
    </>
  ),
  plus: <path d="M12 5.5v13M5.5 12h13" />,
  thumbUp: <path d="M8 10.5v9M8 10.5l3.6-6.2a1.6 1.6 0 0 1 2.9 1.1l-.7 3.6h4.4a2 2 0 0 1 2 2.4l-1.3 6a2 2 0 0 1-2 1.6H8m0-8.5H5.5a1 1 0 0 0-1 1v6.5a1 1 0 0 0 1 1H8" />,
  thumbDown: <path d="M16 13.5v-9M16 13.5l-3.6 6.2a1.6 1.6 0 0 1-2.9-1.1l.7-3.6H5.8a2 2 0 0 1-2-2.4l1.3-6a2 2 0 0 1 2-1.6H16m0 8.5h2.5a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1H16" />,
  quote: <path d="M5 17.5c0-4.5 1.5-8 5-10M13.5 17.5c0-4.5 1.5-8 5-10" />,
  alert: (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 7.75v5M12 16.1v.15" />
    </>
  ),
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 18, ...props }: { name: IconName; size?: number } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {PATHS[name]}
    </svg>
  );
}
