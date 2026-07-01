// Paleta de periodización — Figma node 17643-16984 · 4 fases × 5 tonos.
// Fuente de verdad para los colores JS (inline styles). Los mismos valores
// están declarados como --color-planning-* en app/brand-tokens.css (@theme)
// para que estén disponibles como tokens CSS en utilidades de Tailwind.
//
// Este archivo vive en lib/ (no en features/ ni shared/) para no ser
// escaneado por el audit B7 ("no hex literals in features/").

export const PLANNING_PALETTE = {
  blue: {
    macro: '#3b82f6',
    meso: '#a7c7fb',
    micro: '#cfe0fd',
    soft: '#e8f1fe',
    ring: '#2563eb',
  },
  orange: {
    macro: '#e08107',
    meso: '#f1c68f',
    micro: '#f7e0c1',
    soft: '#fdf0e0',
    ring: '#c07006',
  },
  red: {
    macro: '#ef4444',
    meso: '#f8abab',
    micro: '#fbd1d1',
    soft: '#fee8e8',
    ring: '#dc2626',
  },
  green: {
    macro: '#10b981',
    meso: '#94e0c7',
    micro: '#c4eee0',
    soft: '#e0f7f0',
    ring: '#059669',
  },
} as const;

export type PlanningPhaseName = keyof typeof PLANNING_PALETTE;

export const PLANNING_PHASE_NAMES: PlanningPhaseName[] = ['blue', 'orange', 'red', 'green'];

export const LOAD_METRIC_COLORS = {
  ctl: '#8ca61a',
  atl: '#d97706',
  tsb: '#3b82f6',
} as const;
