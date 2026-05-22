// Typography scale — 6 sizes. New text MUST pick one; do not invent.

export const fontFamily = {
  display: "'Inter Tight', 'Inter', system-ui, sans-serif",
  body: "'Inter', system-ui, sans-serif",
  mono: "'JetBrains Mono', ui-monospace, monospace",
} as const

export const fontSize = {
  xs: { size: '0.75rem', lh: '1rem' },     // 12 / 16
  sm: { size: '0.875rem', lh: '1.25rem' }, // 14 / 20
  base: { size: '1rem', lh: '1.5rem' },    // 16 / 24
  lg: { size: '1.125rem', lh: '1.75rem' }, // 18 / 28
  xl: { size: '1.25rem', lh: '1.75rem' },  // 20 / 28
  '2xl': { size: '1.5rem', lh: '2rem' },   // 24 / 32
  '3xl': { size: '1.875rem', lh: '2.25rem' }, // 30 / 36
  '4xl': { size: '2.25rem', lh: '2.5rem' },   // 36 / 40 — hero
} as const

export const fontWeight = {
  regular: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
} as const

export const letterSpacing = {
  tighter: '-0.04em',
  tight: '-0.02em',
  normal: '0',
  wide: '0.02em',
} as const

export type FontSizeKey = keyof typeof fontSize
