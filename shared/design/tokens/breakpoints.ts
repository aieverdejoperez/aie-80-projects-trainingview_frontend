// Breakpoints — mobile-first. Mirrors the @media queries in global.css and the
// `sm`, `md`, `lg`, `xl`, `2xl` Tailwind variants. Use the named imports
// when you need them in TS (matchMedia, container queries, conditional logic).

export const breakpoints = {
  /** Small phones in landscape, larger phones. */
  sm: 640,
  /** Tablets portrait. */
  md: 768,
  /** Tablets landscape, small laptops — main desktop break. */
  lg: 1024,
  /** Standard desktop. */
  xl: 1280,
  /** Large desktop. */
  '2xl': 1536,
} as const;

export type BreakpointKey = keyof typeof breakpoints;

export const media = {
  sm: `(min-width: ${breakpoints.sm}px)`,
  md: `(min-width: ${breakpoints.md}px)`,
  lg: `(min-width: ${breakpoints.lg}px)`,
  xl: `(min-width: ${breakpoints.xl}px)`,
  '2xl': `(min-width: ${breakpoints['2xl']}px)`,
  reducedMotion: '(prefers-reduced-motion: reduce)',
  dark: '(prefers-color-scheme: dark)',
} as const;
