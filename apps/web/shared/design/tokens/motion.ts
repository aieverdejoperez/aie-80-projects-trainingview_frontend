// Motion tokens — single source of truth for durations and easings.
// Mirrors the CSS variables declared in shared/design/global.css.
// Used by JS-side animations (Framer Motion, manual transitions, Web Animations API).

export const motionDuration = {
  /** Micro-interactions (hover, focus, ripple). */
  fast: 150,
  /** Standard transitions (open/close, state change). */
  base: 250,
  /** Emphasized transitions (page enter, hero reveal). */
  slow: 400,
  /** Long expressive transitions (use sparingly). */
  expressive: 600,
} as const;

export type MotionDuration = keyof typeof motionDuration;

export const motionEasing = {
  /** Default UI easing — exponential ease-out. */
  standard: 'cubic-bezier(0.22, 1, 0.36, 1)',
  /** Emphasized — anticipates, then resolves. */
  emphasize: 'cubic-bezier(0.16, 1, 0.3, 1)',
  /** Decelerate — for elements entering the viewport. */
  decelerate: 'cubic-bezier(0, 0, 0, 1)',
  /** Accelerate — for elements leaving. */
  accelerate: 'cubic-bezier(0.3, 0, 1, 1)',
  /** Linear — only for progress indicators. */
  linear: 'linear',
} as const;

export type MotionEasing = keyof typeof motionEasing;

/** Canonical CSS animation strings used by `.tv-*` classes in global.css. */
export const motionPresets = {
  heroEntrance: `500ms ${motionEasing.emphasize} both`,
  fadeUp: `400ms ${motionEasing.standard} both`,
  rowIn: `240ms ${motionEasing.standard} both`,
  barGrow: `380ms ${motionEasing.standard} both`,
  popIn: `180ms ${motionEasing.standard} both`,
} as const;
