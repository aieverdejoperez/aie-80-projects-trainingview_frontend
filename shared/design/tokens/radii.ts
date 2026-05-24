// Radius scale — pixel-based for crispness at 1x DPR.

export const radii = {
  none: '0',
  sm: '6px',
  md: '8px',
  lg: '12px',
  xl: '16px',
  '2xl': '20px',
  full: '9999px',
} as const;

export type RadiusKey = keyof typeof radii;
