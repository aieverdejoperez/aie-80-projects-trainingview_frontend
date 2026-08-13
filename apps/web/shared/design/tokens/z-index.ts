// Z-index layer map — exhaustive. New stacking contexts MUST pick an existing
// layer or extend this file; never use ad-hoc numbers.

export const zIndex = {
  /** Page content. */
  base: 0,
  /** Sticky headers, sub-navs that scroll-pin. */
  sticky: 20,
  /** Dropdowns, popovers, command-palette suggestions. */
  dropdown: 30,
  /** Modal overlays + dialog backdrops. */
  modal: 50,
  /** Toasts / snackbars. */
  toast: 60,
  /** Tooltips — always on top of toasts so they remain readable. */
  tooltip: 70,
  /** Top-level dev tools (React Query devtools, debug overlays). */
  devtools: 9999,
} as const;

export type ZLayer = keyof typeof zIndex;
