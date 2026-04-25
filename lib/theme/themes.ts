// 9 brand themes — `signature` is the canonical default extracted from real Figma frames
// (R001.C001 + R002.C001) and refined with /ui-ux-pro-max + /impeccable rules.
// The other 8 are alternative variants from BRAND_SYSTEM.md (Summit/Ocean/Track/Carbon/
// Midnight/Forest/Dawn/Eclipse). See `frontend/docs/BRAND_SYSTEM.md` for full catalogue.
// Typography + sport/zone colors are shared; primary palette + font-face vary.

export interface TvTheme {
  id: string;
  name: string;
  subtitle: string;
  primary500: string;
  primary600: string;
  primary700: string;
  primarySoft: string;
  accent: string;
  description: string;
  fontDisplay: string;
  fontBody: string;
  fontMono: string;
  scale: number;
  displayWeight: number;
  displayTrack: string;
  bodyWeight: number;
  bodyTrack: string;
  radius: number;
  displayUpper?: boolean;
}

export const TV_THEMES: TvTheme[] = [
  {
    id: 'signature',
    name: 'Signature',
    subtitle: 'TrainingView canónico',
    primary500: '#1e3575', // navy canónico (CTA primary)
    primary600: '#162958',
    primary700: '#0F1E4D', // hero gradient deep
    primarySoft: '#EEF2FF',
    accent: '#0D9488', // teal canónico (wordmark "View")
    description:
      'El por defecto. Extraído del Figma real (R001.C001 + R002.C001) y refinado con ui-ux-pro-max + impeccable. Profesional sereno, navy + teal.',
    fontDisplay: "'Inter Tight', 'Inter', system-ui, sans-serif",
    fontBody: "'Inter', system-ui, sans-serif",
    fontMono: "'JetBrains Mono', monospace",
    scale: 1,
    displayWeight: 700,
    displayTrack: '-0.02em',
    bodyWeight: 400,
    bodyTrack: '0em',
    radius: 12,
  },
  {
    id: 'summit',
    name: 'Summit',
    subtitle: 'Azul alpino (legacy)',
    primary500: '#1E40AF',
    primary600: '#1E3A8A',
    primary700: '#1E3575',
    primarySoft: '#EEF2FF',
    accent: '#60A5FA',
    description: 'Variante alternativa. Autoridad serena, cumbre alpina (display serif).',
    fontDisplay: "'Instrument Serif', Georgia, serif",
    fontBody: "'Inter', system-ui, sans-serif",
    fontMono: "'JetBrains Mono', monospace",
    scale: 1,
    displayWeight: 400,
    displayTrack: '-0.025em',
    bodyWeight: 400,
    bodyTrack: '0em',
    radius: 12,
  },
  {
    id: 'ocean',
    name: 'Ocean',
    subtitle: 'Azul océano',
    primary500: '#0284C7',
    primary600: '#0369A1',
    primary700: '#075985',
    primarySoft: '#E0F2FE',
    accent: '#38BDF8',
    description: 'Fresco y abierto, para deportes de resistencia.',
    fontDisplay: "'Fraunces', Georgia, serif",
    fontBody: "'Manrope', system-ui, sans-serif",
    fontMono: "'JetBrains Mono', monospace",
    scale: 1.02,
    displayWeight: 400,
    displayTrack: '-0.03em',
    bodyWeight: 400,
    bodyTrack: '-0.005em',
    radius: 14,
  },
  {
    id: 'track',
    name: 'Track',
    subtitle: 'Rojo pista',
    primary500: '#DC2626',
    primary600: '#B91C1C',
    primary700: '#991B1B',
    primarySoft: '#FEF2F2',
    accent: '#F87171',
    description: 'Intensidad, umbral y velocidad pura.',
    fontDisplay: "'Archivo', system-ui, sans-serif",
    fontBody: "'Archivo', system-ui, sans-serif",
    fontMono: "'JetBrains Mono', monospace",
    scale: 1,
    displayWeight: 800,
    displayTrack: '-0.04em',
    bodyWeight: 500,
    bodyTrack: '-0.01em',
    radius: 6,
    displayUpper: true,
  },
  {
    id: 'carbon',
    name: 'Carbon',
    subtitle: 'Gris carbono',
    primary500: '#4B5563',
    primary600: '#374151',
    primary700: '#1F2937',
    primarySoft: '#F3F4F6',
    accent: '#9CA3AF',
    description: 'Minimal, neutral, para datos y analítica.',
    fontDisplay: "'IBM Plex Sans', system-ui, sans-serif",
    fontBody: "'IBM Plex Sans', system-ui, sans-serif",
    fontMono: "'IBM Plex Mono', monospace",
    scale: 0.97,
    displayWeight: 600,
    displayTrack: '-0.02em',
    bodyWeight: 400,
    bodyTrack: '0em',
    radius: 4,
  },
  {
    id: 'midnight',
    name: 'Midnight',
    subtitle: 'Púrpura noche',
    primary500: '#8B5CF6',
    primary600: '#7C3AED',
    primary700: '#6D28D9',
    primarySoft: '#F5F3FF',
    accent: '#C4B5FD',
    description: 'Nocturno, elegante, para coaches premium.',
    fontDisplay: "'Playfair Display', Georgia, serif",
    fontBody: "'Inter', system-ui, sans-serif",
    fontMono: "'JetBrains Mono', monospace",
    scale: 1.04,
    displayWeight: 500,
    displayTrack: '-0.02em',
    bodyWeight: 400,
    bodyTrack: '0em',
    radius: 16,
  },
  {
    id: 'forest',
    name: 'Forest',
    subtitle: 'Verde bosque',
    primary500: '#22C55E',
    primary600: '#16A34A',
    primary700: '#15803D',
    primarySoft: '#F0FDF4',
    accent: '#86EFAC',
    description: 'Trail, outdoor, naturaleza.',
    fontDisplay: "'Fraunces', Georgia, serif",
    fontBody: "'Nunito Sans', system-ui, sans-serif",
    fontMono: "'JetBrains Mono', monospace",
    scale: 1.01,
    displayWeight: 500,
    displayTrack: '-0.015em',
    bodyWeight: 400,
    bodyTrack: '0em',
    radius: 18,
  },
  {
    id: 'dawn',
    name: 'Dawn',
    subtitle: 'Naranja amanecer',
    primary500: '#F97316',
    primary600: '#EA580C',
    primary700: '#C2410C',
    primarySoft: '#FFF7ED',
    accent: '#FDBA74',
    description: 'Energía matinal, calidez y movimiento.',
    fontDisplay: "'DM Serif Display', Georgia, serif",
    fontBody: "'DM Sans', system-ui, sans-serif",
    fontMono: "'DM Mono', monospace",
    scale: 1.03,
    displayWeight: 400,
    displayTrack: '-0.02em',
    bodyWeight: 400,
    bodyTrack: '-0.005em',
    radius: 10,
  },
  {
    id: 'eclipse',
    name: 'Eclipse',
    subtitle: 'Dorado eclipse',
    primary500: '#EAB308',
    primary600: '#CA8A04',
    primary700: '#A16207',
    primarySoft: '#FEFCE8',
    accent: '#FDE68A',
    description: 'Logro, medallas, premium.',
    fontDisplay: "'Cormorant Garamond', Georgia, serif",
    fontBody: "'Inter', system-ui, sans-serif",
    fontMono: "'JetBrains Mono', monospace",
    scale: 1.05,
    displayWeight: 500,
    displayTrack: '-0.02em',
    bodyWeight: 400,
    bodyTrack: '0.005em',
    radius: 8,
  },
];

const STORAGE_KEY = 'tv-theme';

export function applyTheme(theme: TvTheme): void {
  if (typeof document === 'undefined') return;
  const r = document.documentElement.style;
  r.setProperty('--color-primary', theme.primary500);
  r.setProperty('--color-primary-deep', theme.primary700);
  r.setProperty('--color-primary-soft', theme.primarySoft);
  r.setProperty('--color-primary-accent', theme.accent);
  r.setProperty('--font-display', theme.fontDisplay);
  r.setProperty('--font-body', theme.fontBody);
  r.setProperty('--font-mono', theme.fontMono);
  r.setProperty('--scale', String(theme.scale));
  r.setProperty('--display-weight', String(theme.displayWeight));
  r.setProperty('--display-track', theme.displayTrack);
  r.setProperty('--body-weight', String(theme.bodyWeight));
  r.setProperty('--body-track', theme.bodyTrack);
  r.setProperty('--radius-lg', `${theme.radius}px`);
  r.setProperty('--display-transform', theme.displayUpper ? 'uppercase' : 'none');
  document.documentElement.setAttribute('data-theme', theme.id);
  try {
    localStorage.setItem(STORAGE_KEY, theme.id);
  } catch {}
}

export function getStoredTheme(): TvTheme {
  if (typeof window === 'undefined') return TV_THEMES[0]!;
  try {
    const id = localStorage.getItem(STORAGE_KEY);
    return TV_THEMES.find((t) => t.id === id) ?? TV_THEMES[0]!;
  } catch {
    return TV_THEMES[0]!;
  }
}

export function getThemeById(id: string): TvTheme | undefined {
  return TV_THEMES.find((t) => t.id === id);
}
