// Icon library — ported from the bundle's icons.jsx. Line-based SVGs, strokeWidth 2.
// Usage: <Icon name="home" size={18} className="..." />

import type { ReactNode, SVGAttributes } from 'react';
import { cn } from '@/lib/utils/cn';

export type IconName = keyof typeof ICONS;

interface IconProps extends Omit<SVGAttributes<SVGSVGElement>, 'name'> {
  name: IconName | string;
  size?: number;
}

export function Icon({ name, size = 16, className, ...props }: IconProps) {
  const paths = ICONS[name as IconName] ?? ICONS.square;
  return (
    <svg
      className={cn('ic', className)}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {paths}
    </svg>
  );
}

// biome-ignore lint/suspicious/noExplicitAny: SVG path records
const ICONS: Record<string, ReactNode> = {
  home: (
    <>
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9v11h14V9" />
      <path d="M10 20v-6h4v6" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8" r="4" />
      <path d="M2 21v-1a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v1" />
      <path d="M16 4.5a4 4 0 0 1 0 7.5" />
      <path d="M21 21v-1a5 5 0 0 0-4-4.9" />
    </>
  ),
  message: <path d="M3 11.5a8 8 0 0 1 8-8h2a8 8 0 0 1 8 8 8 8 0 0 1-8 8H8l-5 3z" />,
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </>
  ),
  session: (
    <>
      <path d="M4 4h16v16H4z" />
      <path d="M9 9h6v6H9z" />
    </>
  ),
  seasons: <path d="M3 6h18M3 12h12M3 18h6" />,
  coach: (
    <>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20a7 7 0 0 1 14 0" />
      <path d="m16 14 2-2 2 2" />
    </>
  ),
  team: (
    <>
      <circle cx="12" cy="7" r="3" />
      <path d="M5 21v-1a5 5 0 0 1 14 0v1" />
      <circle cx="5" cy="11" r="2" />
      <circle cx="19" cy="11" r="2" />
    </>
  ),
  perf: (
    <>
      <path d="M3 20V4" />
      <path d="M3 20h18" />
      <path d="m7 15 4-5 3 3 5-7" />
    </>
  ),
  library: (
    <>
      <path d="M4 4h4v16H4z" />
      <path d="M10 4h4v16h-4z" />
      <path d="m17 5 4 14-3 1L14 6z" />
    </>
  ),
  monitor: (
    <>
      <rect x="2" y="5" width="20" height="14" rx="2" />
      <path d="M8 19h8" />
      <path d="m7 12 2 3 3-6 2 4 2-2" />
    </>
  ),
  outdoor: (
    <>
      <circle cx="12" cy="10" r="3" />
      <path d="M12 22s7-7 7-12a7 7 0 0 0-14 0c0 5 7 12 7 12z" />
    </>
  ),
  indoor: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="1" />
      <path d="M3 10h18M8 4v16" />
    </>
  ),
  test: (
    <>
      <path d="M9 3h6v4l5 13a2 2 0 0 1-1.9 2.7H5.9A2 2 0 0 1 4 20l5-13z" />
      <path d="M9 14h6" />
    </>
  ),
  device: (
    <>
      <rect x="7" y="2" width="10" height="20" rx="2" />
      <path d="M11 18h2" />
    </>
  ),
  stream: (
    <>
      <path d="M5 6s2 3 2 6-2 6-2 6M19 6s-2 3-2 6 2 6 2 6" />
      <circle cx="12" cy="12" r="2.5" />
    </>
  ),
  group: (
    <>
      <circle cx="9" cy="9" r="4" />
      <path d="M2 21v-1a6 6 0 0 1 7-5.9" />
      <circle cx="17" cy="11" r="3" />
      <path d="M22 20.5v-.5a5 5 0 0 0-5-5" />
    </>
  ),
  trophy: (
    <>
      <path d="M7 4h10v5a5 5 0 0 1-10 0z" />
      <path d="M3 6h4M17 6h4M9 14h6M10 20h4M12 14v6" />
    </>
  ),
  route: (
    <>
      <circle cx="6" cy="19" r="2" />
      <circle cx="18" cy="5" r="2" />
      <path d="M8 19h6a4 4 0 0 0 0-8H10a4 4 0 0 1 0-8h6" />
    </>
  ),
  event: (
    <path d="M17 10h4V6l-3-3v4l-4-1-5 2-5 5v7h4v-4l5-2 2 3 3-2v-3l3 3h-3" />
  ),
  game: (
    <>
      <rect x="3" y="8" width="18" height="10" rx="4" />
      <path d="M8 13h3M9.5 11.5v3M16 11v.01M18 13v.01" />
    </>
  ),
  bag: (
    <>
      <path d="M6 8V6a6 6 0 0 1 12 0v2" />
      <path d="M4 8h16l-1 12H5z" />
    </>
  ),
  dashboard: (
    <>
      <rect x="3" y="3" width="8" height="10" rx="1.5" />
      <rect x="13" y="3" width="8" height="6" rx="1.5" />
      <rect x="13" y="11" width="8" height="10" rx="1.5" />
      <rect x="3" y="15" width="8" height="6" rx="1.5" />
    </>
  ),
  client: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21v-1a7 7 0 0 1 14 0v1" />
    </>
  ),
  service: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <path d="M4 10h16M10 10v10" />
    </>
  ),
  bill: (
    <>
      <path d="M5 3h14v18l-3-2-3 2-3-2-3 2-2-1.5z" />
      <path d="M9 8h6M9 12h6M9 16h3" />
    </>
  ),
  report: (
    <>
      <path d="M5 4h12l4 4v12H5z" />
      <path d="M13 4v5h5" />
      <path d="m9 14 2 2 4-4" />
    </>
  ),
  marketing: (
    <>
      <path d="M3 11v2a2 2 0 0 0 2 2h1l3 4 1-.5V8.5L9 8H5a2 2 0 0 0-2 2z" />
      <path d="M10 8c4 0 8-2 10-4v14c-2-2-6-4-10-4" />
    </>
  ),
  link: (
    <>
      <path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1" />
      <path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" />
    </>
  ),
  network: (
    <>
      <circle cx="6" cy="6" r="2.5" />
      <circle cx="18" cy="6" r="2.5" />
      <circle cx="6" cy="18" r="2.5" />
      <circle cx="18" cy="18" r="2.5" />
      <circle cx="12" cy="12" r="2.5" />
      <path d="m7.5 7.5 3 3M16.5 7.5l-3 3M7.5 16.5l3-3M16.5 16.5l-3-3" />
    </>
  ),
  proposal: (
    <>
      <path d="M5 4h10l4 4v12H5z" />
      <path d="M9 13h6M9 17h3M15 4v4h4" />
    </>
  ),
  contract: (
    <>
      <path d="M7 3h10v18H7z" />
      <path d="M10 7h4M10 11h4M10 15h3" />
      <path d="M14 18l1.5 1.5L19 16" />
    </>
  ),
  pay: (
    <>
      <rect x="2" y="6" width="20" height="12" rx="2" />
      <path d="M2 10h20" />
      <path d="M6 15h3" />
    </>
  ),
  review: <path d="m12 3 2.6 5.6 6 .9-4.4 4.2 1 6-5.2-2.8L6.8 20l1-6L3.4 9.5l6-.9z" />,
  cog: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 13.4a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V19a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H5a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H11a1.7 1.7 0 0 0 1-1.5V5a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V11a1.7 1.7 0 0 0 1.5 1H19a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
    </>
  ),
  store: (
    <>
      <path d="M3 9 5 4h14l2 5" />
      <path d="M3 9v11h18V9" />
      <path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
    </>
  ),
  ticket: (
    <>
      <path d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4z" />
      <path d="M13 6v12" />
    </>
  ),
  briefcase: (
    <>
      <rect x="3" y="7" width="18" height="13" rx="2" />
      <path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" />
      <path d="M3 13h18" />
    </>
  ),
  grad: (
    <>
      <path d="M2 9l10-4 10 4-10 4z" />
      <path d="M6 11v4c0 2 3 3 6 3s6-1 6-3v-4" />
      <path d="M22 9v5" />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.5a2.5 2.5 0 0 1 5 0c0 2-2.5 2-2.5 3.5" />
      <path d="M12 17v.01" />
    </>
  ),
  profile: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21v-1a7 7 0 0 1 14 0v1" />
    </>
  ),
  privacy: (
    <>
      <path d="M12 3 5 6v6c0 4 3 7 7 9 4-2 7-5 7-9V6z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  bell: (
    <>
      <path d="M6 9a6 6 0 1 1 12 0v4l2 3H4l2-3z" />
      <path d="M10 19a2 2 0 0 0 4 0" />
    </>
  ),
  plug: (
    <>
      <path d="M9 2v4M15 2v4" />
      <path d="M5 9h14v4a6 6 0 0 1-6 6h-2a6 6 0 0 1-6-6z" />
      <path d="M12 19v3" />
    </>
  ),
  star: <path d="m12 3 2.6 5.6 6 .9-4.4 4.2 1 6-5.2-2.8L6.8 20l1-6L3.4 9.5l6-.9z" />,
  sliders: (
    <>
      <path d="M4 6h12M4 12h6M4 18h16" />
      <circle cx="18" cy="6" r="2" />
      <circle cx="12" cy="12" r="2" />
      <circle cx="16" cy="18" r="2" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" />
    </>
  ),
  chevron: <path d="m9 6 6 6-6 6" />,
  plus: <path d="M12 5v14M5 12h14" />,
  palette: (
    <>
      <path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 2-2 0-.6-.2-1.1-.6-1.4-.3-.3-.4-.6-.4-1 0-1 .8-1.6 1.6-1.6H17a4 4 0 0 0 4-4c0-4.4-4-8-9-8z" />
      <circle cx="7.5" cy="11.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="10" cy="7.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="14.5" cy="7.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="17.5" cy="11.5" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  filter: <path d="M3 5h18l-7 9v6l-4-2v-4z" />,
  download: (
    <>
      <path d="M12 4v12" />
      <path d="m7 11 5 5 5-5" />
      <path d="M4 20h16" />
    </>
  ),
  mic: (
    <>
      <rect x="9" y="3" width="6" height="12" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0" />
      <path d="M12 18v3" />
    </>
  ),
  logout: (
    <>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="m16 17 5-5-5-5" />
      <path d="M21 12H9" />
    </>
  ),
  switch: (
    <>
      <path d="M3 12h14M13 8l4 4-4 4" />
      <path d="M21 12a9 9 0 1 1-8-8.9" />
    </>
  ),
  square: <rect x="4" y="4" width="16" height="16" />,
  chart: (
    <>
      <rect x="3" y="11" width="4" height="10" />
      <rect x="10" y="6" width="4" height="15" />
      <rect x="17" y="2" width="4" height="19" />
    </>
  ),
  mountain: (
    <>
      <path d="m3 20 6-10 3 4 3-6 6 12z" />
      <circle cx="16" cy="6" r="1.5" fill="currentColor" stroke="none" />
    </>
  ),
  x: <path d="m6 6 12 12M18 6 6 18" />,
  more: (
    <>
      <circle cx="6" cy="12" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="18" cy="12" r="1.5" fill="currentColor" stroke="none" />
    </>
  ),
};
