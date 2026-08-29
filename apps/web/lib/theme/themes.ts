// 19 themes — generados desde frontend/docs/BRAND_SYSTEM.md (signature canonical + 18 variants).
// Cada tema controla: paleta completa (primary/accent/surfaces/borders/text), tipografías
// (display/body/mono + weights + tracking), densidad (radius/shadow), pattern de fondo.
// applyTheme() inyecta TODOS los tokens como CSS vars para que el cambio sea integral.

export type TvCategory =
  | 'signature'
  | 'athletic'
  | 'data'
  | 'nature'
  | 'premium'
  | 'nocturnal'
  | 'minimal';

export interface TvTheme {
  id: string;
  name: string;
  subtitle: string;
  category: TvCategory;
  description: string;

  // Brand
  primary: string;
  primaryDeep: string;
  primaryLight: string;
  primarySoft: string;
  accent: string;
  accentSoft: string;

  // Surfaces
  bg: string;
  surface: string;
  surfaceMuted: string;
  surfaceInset: string;

  // Borders
  border: string;
  borderSoft: string;

  // Text
  textStrong: string;
  text: string;
  textMuted: string;
  textFaint: string;

  // Typography
  fontDisplay: string;
  fontBody: string;
  fontMono: string;
  displayWeight: number;
  displayTrack: string;
  bodyWeight: number;
  bodyTrack: string;
  displayUpper?: boolean;
  scale: number;

  // Spatial
  radiusSm: number;
  radiusMd: number;
  radiusLg: number;
  shadowSoft: string;
  shadowMd: string;
  shadowLg: string;
  shadowCta: string;

  // Misc
  isDark?: boolean;
}

// ──────────────────────────────── HELPERS ────────────────────────────────
const SHADOWS = {
  soft: {
    sm: '0 1px 2px oklch(20% 0.05 265 / 0.04)',
    md: '0 1px 2px oklch(20% 0.05 265 / 0.04), 0 4px 12px oklch(20% 0.05 265 / 0.06)',
    lg: '0 1px 2px oklch(20% 0.05 265 / 0.04), 0 12px 28px oklch(20% 0.05 265 / 0.08)',
  },
  hard: {
    sm: '0 2px 0 rgba(0,0,0,0.06)',
    md: '0 4px 0 rgba(0,0,0,0.08)',
    lg: '0 6px 0 rgba(0,0,0,0.10)',
  },
  glow: {
    sm: '0 0 0 1px rgba(255,255,255,0.04), 0 1px 3px rgba(0,0,0,0.4)',
    md: '0 0 0 1px rgba(255,255,255,0.06), 0 8px 24px rgba(0,0,0,0.5)',
    lg: '0 0 0 1px rgba(255,255,255,0.08), 0 24px 48px rgba(0,0,0,0.6)',
  },
};

// ──────────────────────────────── 19 THEMES ────────────────────────────────
export const TV_THEMES: TvTheme[] = [
  // 1. SIGNATURE — DEFAULT canónico (extraído del Figma · OKLCH compliance §7 BRAND_SYSTEM)
  {
    id: 'signature',
    name: 'Signature',
    subtitle: 'TrainingView canónico',
    category: 'signature',
    description:
      'Por defecto. Branding consolidado: lima #ccff00 (acento/CTA, fondo + texto oscuro), superficies blancas, texto onyx/olivo, tipografía Montserrat (display) + Hanken Grotesk (body). Sistema plano (sin sombras).',
    primary: '#ccff00',
    primaryDeep: '#b2e000',
    primaryLight: '#d9ff4d',
    primarySoft: '#f4ffcc',
    accent: '#ccff00',
    accentSoft: '#f4ffcc',
    bg: '#f9f9fb',
    surface: '#ffffff',
    surfaceMuted: '#f5f3f3',
    surfaceInset: '#f5f3f3',
    border: '#e0e0e5',
    borderSoft: '#f5f3f3',
    textStrong: '#1a1c1d',
    text: '#1a1c1d',
    textMuted: '#454934',
    textFaint: '#6b6f57',
    fontDisplay: "var(--font-display-src), 'Montserrat', system-ui, sans-serif",
    fontBody: "var(--font-body-src), 'Hanken Grotesk', system-ui, sans-serif",
    fontMono: "'JetBrains Mono', monospace",
    displayWeight: 800,
    displayTrack: '-0.02em',
    bodyWeight: 400,
    bodyTrack: '0em',
    scale: 1,
    radiusSm: 4,
    radiusMd: 8,
    radiusLg: 12,
    shadowSoft: 'none',
    shadowMd: 'none',
    shadowLg: 'none',
    shadowCta: 'none',
  },

  // 1b. SIGNATURE DARK
  {
    id: 'signature-dark',
    name: 'Signature Dark',
    subtitle: 'TrainingView Dark Mode',
    category: 'signature',
    description: 'Versión oscura de Signature. Superficies oscuras con acentos en lima #ccff00.',
    primary: '#ccff00',
    primaryDeep: '#b2e000',
    primaryLight: '#d9ff4d',
    primarySoft: '#2a3300',
    accent: '#ccff00',
    accentSoft: '#2a3300',
    bg: '#0a0a0a',
    surface: '#141414',
    surfaceMuted: '#1f1f1f',
    surfaceInset: '#262626',
    border: '#262626',
    borderSoft: '#1f1f1f',
    textStrong: '#ffffff',
    text: '#e5e5e5',
    textMuted: '#a3a3a3',
    textFaint: '#737373',
    fontDisplay: "var(--font-display-src), 'Montserrat', system-ui, sans-serif",
    fontBody: "var(--font-body-src), 'Hanken Grotesk', system-ui, sans-serif",
    fontMono: "'JetBrains Mono', monospace",
    displayWeight: 800,
    displayTrack: '-0.02em',
    bodyWeight: 400,
    bodyTrack: '0em',
    scale: 1,
    radiusSm: 4,
    radiusMd: 8,
    radiusLg: 12,
    shadowSoft: 'none',
    shadowMd: 'none',
    shadowLg: 'none',
    shadowCta: 'none',
    isDark: true,
  },

  // 2. ATHLETIC-TRACK — Pista
  {
    id: 'athletic-track',
    name: 'Track',
    subtitle: 'Pista acuteLoadética',
    category: 'athletic',
    description: 'Intensidad, umbral y velocidad. Block-based, headlines uppercase.',
    primary: '#DC2626',
    primaryDeep: '#991B1B',
    primaryLight: '#EF4444',
    primarySoft: '#FEF2F2',
    accent: '#F59E0B',
    accentSoft: '#FEF3C7',
    bg: '#FAFAFA',
    surface: '#FFFFFF',
    surfaceMuted: '#F5F5F5',
    surfaceInset: '#EBEBEB',
    border: '#E5E5E5',
    borderSoft: '#F0F0F0',
    textStrong: '#0A0A0A',
    text: '#1F2937',
    textMuted: '#6B7280',
    textFaint: '#9CA3AF',
    fontDisplay: "'Barlow Condensed', 'Inter', sans-serif",
    fontBody: "'Barlow', 'Inter', sans-serif",
    fontMono: "'JetBrains Mono', monospace",
    displayWeight: 800,
    displayTrack: '-0.04em',
    bodyWeight: 500,
    bodyTrack: '-0.005em',
    displayUpper: true,
    scale: 1,
    radiusSm: 3,
    radiusMd: 4,
    radiusLg: 6,
    shadowSoft: SHADOWS.hard.sm,
    shadowMd: SHADOWS.hard.md,
    shadowLg: SHADOWS.hard.lg,
    shadowCta: '0 6px 0 rgba(153,27,27,0.25)',
  },

  // 3. ATHLETIC-STADIUM
  {
    id: 'athletic-stadium',
    name: 'Stadium',
    subtitle: 'Estadio',
    category: 'athletic',
    description: 'Energía deportiva controlada, equipo, competición.',
    primary: '#1e3575',
    primaryDeep: '#162958',
    primaryLight: '#2B4A9F',
    primarySoft: '#EEF2FF',
    accent: '#10B981',
    accentSoft: '#D1FAE5',
    bg: '#F5F5F5',
    surface: '#FFFFFF',
    surfaceMuted: '#EEEEEE',
    surfaceInset: '#E5E5E5',
    border: '#D4D4D8',
    borderSoft: '#E5E5E5',
    textStrong: '#171717',
    text: '#262626',
    textMuted: '#525252',
    textFaint: '#737373',
    fontDisplay: "'Inter Tight', 'Inter', sans-serif",
    fontBody: "'Inter', sans-serif",
    fontMono: "'JetBrains Mono', monospace",
    displayWeight: 700,
    displayTrack: '-0.025em',
    bodyWeight: 500,
    bodyTrack: '0em',
    scale: 1,
    radiusSm: 6,
    radiusMd: 8,
    radiusLg: 10,
    shadowSoft: SHADOWS.soft.sm,
    shadowMd: SHADOWS.soft.md,
    shadowLg: SHADOWS.soft.lg,
    shadowCta: '0 6px 16px rgba(16,185,129,0.3)',
  },

  // 4. ATHLETIC-VIBRANT
  {
    id: 'athletic-vibrant',
    name: 'Vibrant',
    subtitle: 'Vibrante multi-deporte',
    category: 'athletic',
    description: 'Block-based, energético, multi-deporte simultáneo.',
    primary: '#1e3575',
    primaryDeep: '#0F1E4D',
    primaryLight: '#2B4A9F',
    primarySoft: '#EEF2FF',
    accent: '#EF4444',
    accentSoft: '#FECACA',
    bg: '#FAFAFA',
    surface: '#FFFFFF',
    surfaceMuted: '#F5F5F5',
    surfaceInset: '#EBEBEB',
    border: '#E4E4E7',
    borderSoft: '#F1F1F4',
    textStrong: '#0A0A0A',
    text: '#1F2937',
    textMuted: '#6B7280',
    textFaint: '#9CA3AF',
    fontDisplay: "'Barlow Condensed', 'Inter', sans-serif",
    fontBody: "'Barlow', 'Inter', sans-serif",
    fontMono: "'JetBrains Mono', monospace",
    displayWeight: 700,
    displayTrack: '-0.035em',
    bodyWeight: 500,
    bodyTrack: '-0.005em',
    scale: 1,
    radiusSm: 4,
    radiusMd: 6,
    radiusLg: 8,
    shadowSoft: SHADOWS.soft.sm,
    shadowMd: SHADOWS.soft.md,
    shadowLg: SHADOWS.soft.lg,
    shadowCta: '0 6px 16px rgba(239,68,68,0.3)',
  },

  // 5. ATHLETIC-CONDENSED — elite
  {
    id: 'athletic-condensed',
    name: 'Condensed',
    subtitle: 'Elite condensed',
    category: 'athletic',
    description: 'Elite training, performance crudo, contraste extremo.',
    primary: '#1e3575',
    primaryDeep: '#0A0A0A',
    primaryLight: '#2B4A9F',
    primarySoft: '#1A1A1A',
    accent: '#39FF14',
    accentSoft: '#1F2A14',
    bg: '#0A0A0A',
    surface: '#141414',
    surfaceMuted: '#1F1F1F',
    surfaceInset: '#262626',
    border: '#262626',
    borderSoft: '#1F1F1F',
    textStrong: '#FFFFFF',
    text: '#E5E5E5',
    textMuted: '#A3A3A3',
    textFaint: '#737373',
    fontDisplay: "'Barlow Condensed', 'Inter', sans-serif",
    fontBody: "'Inter', sans-serif",
    fontMono: "'JetBrains Mono', monospace",
    displayWeight: 900,
    displayTrack: '-0.045em',
    bodyWeight: 400,
    bodyTrack: '0em',
    displayUpper: true,
    scale: 1,
    radiusSm: 2,
    radiusMd: 4,
    radiusLg: 4,
    shadowSoft: SHADOWS.glow.sm,
    shadowMd: SHADOWS.glow.md,
    shadowLg: SHADOWS.glow.lg,
    shadowCta: '0 0 0 1px #39FF14, 0 0 24px rgba(57,255,20,0.3)',
    isDark: true,
  },

  // 6. DATA-EXECUTIVE
  {
    id: 'data-executive',
    name: 'Executive',
    subtitle: 'Ejecutivo',
    category: 'data',
    description: 'Decisión, autoridad, summary view, trend indicators.',
    primary: '#1e3575',
    primaryDeep: '#0F1E4D',
    primaryLight: '#2B4A9F',
    primarySoft: '#EEF2FF',
    accent: '#475569',
    accentSoft: '#F1F5F9',
    bg: '#FFFFFF',
    surface: '#FFFFFF',
    surfaceMuted: '#F8FAFC',
    surfaceInset: '#F1F5F9',
    border: '#E2E8F0',
    borderSoft: '#F1F5F9',
    textStrong: '#0F172A',
    text: '#1E293B',
    textMuted: '#475569',
    textFaint: '#64748B',
    fontDisplay: "'Inter', system-ui, sans-serif",
    fontBody: "'Inter', system-ui, sans-serif",
    fontMono: "'JetBrains Mono', monospace",
    displayWeight: 600,
    displayTrack: '-0.02em',
    bodyWeight: 400,
    bodyTrack: '0em',
    scale: 1,
    radiusSm: 6,
    radiusMd: 8,
    radiusLg: 8,
    shadowSoft: SHADOWS.soft.sm,
    shadowMd: SHADOWS.soft.md,
    shadowLg: SHADOWS.soft.lg,
    shadowCta: '0 2px 6px rgba(15,23,42,0.10)',
  },

  // 7. DATA-DENSE
  {
    id: 'data-dense',
    name: 'Dense',
    subtitle: 'Dense Dashboard',
    category: 'data',
    description: 'Maximum data visibility, hover tooltips, filter chips.',
    primary: '#1e3575',
    primaryDeep: '#0F1E4D',
    primaryLight: '#2B4A9F',
    primarySoft: '#EEF2FF',
    accent: '#0EA5E9',
    accentSoft: '#E0F2FE',
    bg: '#F5F5F5',
    surface: '#FFFFFF',
    surfaceMuted: '#FAFAFA',
    surfaceInset: '#F0F0F0',
    border: '#E5E5E5',
    borderSoft: '#EFEFEF',
    textStrong: '#171717',
    text: '#262626',
    textMuted: '#525252',
    textFaint: '#737373',
    fontDisplay: "'Inter', system-ui, sans-serif",
    fontBody: "'Inter', system-ui, sans-serif",
    fontMono: "'JetBrains Mono', monospace",
    displayWeight: 600,
    displayTrack: '-0.015em',
    bodyWeight: 400,
    bodyTrack: '0em',
    scale: 0.96,
    radiusSm: 3,
    radiusMd: 4,
    radiusLg: 6,
    shadowSoft: SHADOWS.soft.sm,
    shadowMd: SHADOWS.soft.md,
    shadowLg: SHADOWS.soft.lg,
    shadowCta: '0 1px 3px rgba(15,23,42,0.10)',
  },

  // 8. DATA-REALTIME
  {
    id: 'data-realtime',
    name: 'Realtime',
    subtitle: 'Real-Time monitoring',
    category: 'data',
    description: 'Live monitoring, status indicators, smooth data stream.',
    primary: '#1e3575',
    primaryDeep: '#0F1E4D',
    primaryLight: '#2B4A9F',
    primarySoft: '#EEF2FF',
    accent: '#22C55E',
    accentSoft: '#DCFCE7',
    bg: '#FAFAFC',
    surface: '#FFFFFF',
    surfaceMuted: '#F4F5F9',
    surfaceInset: '#E9EBF1',
    border: '#E2E5EF',
    borderSoft: '#EEF0F5',
    textStrong: '#0F172A',
    text: '#1E293B',
    textMuted: '#475569',
    textFaint: '#64748B',
    fontDisplay: "'Inter Tight', 'Inter', sans-serif",
    fontBody: "'Inter', system-ui, sans-serif",
    fontMono: "'JetBrains Mono', monospace",
    displayWeight: 700,
    displayTrack: '-0.02em',
    bodyWeight: 400,
    bodyTrack: '0em',
    scale: 1,
    radiusSm: 6,
    radiusMd: 8,
    radiusLg: 10,
    shadowSoft: SHADOWS.soft.sm,
    shadowMd: SHADOWS.soft.md,
    shadowLg: SHADOWS.soft.lg,
    shadowCta: '0 4px 12px rgba(34,197,94,0.3)',
  },

  // 9. DATA-HEATMAP
  {
    id: 'data-heatmap',
    name: 'Heatmap',
    subtitle: 'Heat Map',
    category: 'data',
    description: 'Intensity matrices, correlation analysis, behavior heatmaps.',
    primary: '#0080FF',
    primaryDeep: '#0050C8',
    primaryLight: '#3399FF',
    primarySoft: '#E5F1FF',
    accent: '#FF4D4D',
    accentSoft: '#FFE5E5',
    bg: '#FAFAFC',
    surface: '#FFFFFF',
    surfaceMuted: '#F5F7FA',
    surfaceInset: '#EBF0F5',
    border: '#E2E8F0',
    borderSoft: '#EDF2F7',
    textStrong: '#0F172A',
    text: '#1E293B',
    textMuted: '#475569',
    textFaint: '#64748B',
    fontDisplay: "'Inter', system-ui, sans-serif",
    fontBody: "'Inter', system-ui, sans-serif",
    fontMono: "'JetBrains Mono', monospace",
    displayWeight: 600,
    displayTrack: '-0.018em',
    bodyWeight: 400,
    bodyTrack: '0em',
    scale: 1,
    radiusSm: 4,
    radiusMd: 6,
    radiusLg: 8,
    shadowSoft: SHADOWS.soft.sm,
    shadowMd: SHADOWS.soft.md,
    shadowLg: SHADOWS.soft.lg,
    shadowCta: 'linear-gradient(135deg, #0080FF, #FF4D4D)',
  },

  // 10. NATURE-TRAIL
  {
    id: 'nature-trail',
    name: 'Trail',
    subtitle: 'Sendero outdoor',
    category: 'nature',
    description: 'Outdoor, trail, naturaleza, sustainability.',
    primary: '#228B22',
    primaryDeep: '#15803D',
    primaryLight: '#22C55E',
    primarySoft: '#F0FDF4',
    accent: '#8B4513',
    accentSoft: '#F5F0E8',
    bg: '#F8F6EE',
    surface: '#FEFCF5',
    surfaceMuted: '#F5F2E5',
    surfaceInset: '#EBE7D5',
    border: '#E5DFC8',
    borderSoft: '#F0EDDA',
    textStrong: '#1F3A1F',
    text: '#2E4A2E',
    textMuted: '#5C6E5C',
    textFaint: '#869C86',
    fontDisplay: "'Fraunces', Georgia, serif",
    fontBody: "'Nunito Sans', system-ui, sans-serif",
    fontMono: "'JetBrains Mono', monospace",
    displayWeight: 500,
    displayTrack: '-0.015em',
    bodyWeight: 400,
    bodyTrack: '0em',
    scale: 1.01,
    radiusSm: 12,
    radiusMd: 16,
    radiusLg: 18,
    shadowSoft: '0 1px 2px rgba(34,139,34,0.06)',
    shadowMd: '0 4px 12px rgba(34,139,34,0.10)',
    shadowLg: '0 12px 28px rgba(34,139,34,0.14)',
    shadowCta: '0 6px 16px rgba(34,139,34,0.30)',
  },

  // 11. NATURE-ZEN
  {
    id: 'nature-zen',
    name: 'Zen',
    subtitle: 'Wellness recovery',
    category: 'nature',
    description: 'Wellness, meditación, recovery, low-stress.',
    primary: '#7DD3FC',
    primaryDeep: '#0EA5E9',
    primaryLight: '#BAE6FD',
    primarySoft: '#F0F9FF',
    accent: '#F5A8B8',
    accentSoft: '#FCE7EE',
    bg: '#FAFBFC',
    surface: '#FFFFFF',
    surfaceMuted: '#F4F7FA',
    surfaceInset: '#EAF0F5',
    border: '#E0E8F0',
    borderSoft: '#EDF2F7',
    textStrong: '#1e3575',
    text: '#2C3D5C',
    textMuted: '#5E6C84',
    textFaint: '#8E97A8',
    fontDisplay: "'DM Serif Display', Georgia, serif",
    fontBody: "'DM Sans', system-ui, sans-serif",
    fontMono: "'DM Mono', 'JetBrains Mono', monospace",
    displayWeight: 400,
    displayTrack: '-0.01em',
    bodyWeight: 400,
    bodyTrack: '0em',
    scale: 1.02,
    radiusSm: 12,
    radiusMd: 14,
    radiusLg: 16,
    shadowSoft: '0 1px 3px rgba(125,211,252,0.10)',
    shadowMd: '0 4px 16px rgba(125,211,252,0.18)',
    shadowLg: '0 16px 40px rgba(125,211,252,0.22)',
    shadowCta: '0 6px 20px rgba(125,211,252,0.40)',
  },

  // 12. NATURE-ORGANIC
  {
    id: 'nature-organic',
    name: 'Organic',
    subtitle: 'Biophilic',
    category: 'nature',
    description: 'Nature-inspired, biomimetic, life-like, generative.',
    primary: '#15803D',
    primaryDeep: '#14532D',
    primaryLight: '#22C55E',
    primarySoft: '#DCFCE7',
    accent: '#92400E',
    accentSoft: '#FEF3C7',
    bg: '#FEFBF3',
    surface: '#FFFFFF',
    surfaceMuted: '#FAF6E8',
    surfaceInset: '#F0EAD6',
    border: '#E8DFC4',
    borderSoft: '#F2EDD8',
    textStrong: '#1F2419',
    text: '#2E3525',
    textMuted: '#5A634A',
    textFaint: '#85906F',
    fontDisplay: "'Fraunces', Georgia, serif",
    fontBody: "'Manrope', system-ui, sans-serif",
    fontMono: "'JetBrains Mono', monospace",
    displayWeight: 500,
    displayTrack: '-0.02em',
    bodyWeight: 400,
    bodyTrack: '0em',
    scale: 1.03,
    radiusSm: 16,
    radiusMd: 20,
    radiusLg: 24,
    shadowSoft: '0 2px 6px rgba(21,128,61,0.06)',
    shadowMd: '0 6px 20px rgba(21,128,61,0.10)',
    shadowLg: '0 16px 40px rgba(21,128,61,0.14)',
    shadowCta: '0 8px 24px rgba(21,128,61,0.30)',
  },

  // 13. PREMIUM-ECLIPSE
  {
    id: 'premium-eclipse',
    name: 'Eclipse',
    subtitle: 'Gold premium',
    category: 'premium',
    description: 'Logro, medallas, premium, achievement.',
    primary: '#0A0A0A',
    primaryDeep: '#000000',
    primaryLight: '#262626',
    primarySoft: '#FAFAF9',
    accent: '#EAB308',
    accentSoft: '#FEF9C3',
    bg: '#FAFAF9',
    surface: '#FFFFFF',
    surfaceMuted: '#F5F5F4',
    surfaceInset: '#E7E5E4',
    border: '#D6D3D1',
    borderSoft: '#E7E5E4',
    textStrong: '#0A0A0A',
    text: '#1C1917',
    textMuted: '#57534E',
    textFaint: '#A8A29E',
    fontDisplay: "'Cormorant Garamond', Georgia, serif",
    fontBody: "'Inter', system-ui, sans-serif",
    fontMono: "'JetBrains Mono', monospace",
    displayWeight: 500,
    displayTrack: '-0.02em',
    bodyWeight: 400,
    bodyTrack: '0.005em',
    scale: 1.05,
    radiusSm: 4,
    radiusMd: 6,
    radiusLg: 8,
    shadowSoft: '0 1px 2px rgba(10,10,10,0.05)',
    shadowMd: '0 2px 8px rgba(10,10,10,0.08)',
    shadowLg: '0 12px 28px rgba(10,10,10,0.12)',
    shadowCta: '0 0 0 1px #EAB308, 0 4px 12px rgba(234,179,8,0.30)',
  },

  // 14. PREMIUM-EDITORIAL
  {
    id: 'premium-editorial',
    name: 'Editorial',
    subtitle: 'Statement minimal',
    category: 'premium',
    description: 'Exaggerated minimalism, editorial fashion, statement.',
    primary: '#000000',
    primaryDeep: '#000000',
    primaryLight: '#1F2937',
    primarySoft: '#F4F4F5',
    accent: '#1e3575',
    accentSoft: '#EEF2FF',
    bg: '#FFFFFF',
    surface: '#FFFFFF',
    surfaceMuted: '#FAFAFA',
    surfaceInset: '#F4F4F5',
    border: '#E4E4E7',
    borderSoft: '#F4F4F5',
    textStrong: '#000000',
    text: '#171717',
    textMuted: '#525252',
    textFaint: '#A1A1AA',
    fontDisplay: "'Playfair Display', Georgia, serif",
    fontBody: "'Inter', system-ui, sans-serif",
    fontMono: "'JetBrains Mono', monospace",
    displayWeight: 700,
    displayTrack: '-0.025em',
    bodyWeight: 400,
    bodyTrack: '0em',
    scale: 1.08,
    radiusSm: 0,
    radiusMd: 2,
    radiusLg: 4,
    shadowSoft: '0 0 0 1px rgba(0,0,0,0.04)',
    shadowMd: '0 1px 0 rgba(0,0,0,0.06)',
    shadowLg: '0 2px 0 rgba(0,0,0,0.08)',
    shadowCta: 'none',
  },

  // 15. PREMIUM-TRUST
  {
    id: 'premium-trust',
    name: 'Trust',
    subtitle: 'Authority KYC',
    category: 'premium',
    description: 'Healthcare, financial trust, certificación, KYC.',
    primary: '#0F1E4D',
    primaryDeep: '#0A1535',
    primaryLight: '#1e3575',
    primarySoft: '#EEF2FF',
    accent: '#A16207',
    accentSoft: '#FEF3C7',
    bg: '#FAFAFA',
    surface: '#FFFFFF',
    surfaceMuted: '#F4F4F5',
    surfaceInset: '#E4E4E7',
    border: '#D4D4D8',
    borderSoft: '#E4E4E7',
    textStrong: '#0A1535',
    text: '#1F2937',
    textMuted: '#4B5563',
    textFaint: '#6B7280',
    fontDisplay: "'IBM Plex Sans', system-ui, sans-serif",
    fontBody: "'IBM Plex Sans', system-ui, sans-serif",
    fontMono: "'IBM Plex Mono', monospace",
    displayWeight: 600,
    displayTrack: '-0.015em',
    bodyWeight: 400,
    bodyTrack: '0em',
    scale: 0.99,
    radiusSm: 6,
    radiusMd: 8,
    radiusLg: 8,
    shadowSoft: SHADOWS.soft.sm,
    shadowMd: SHADOWS.soft.md,
    shadowLg: SHADOWS.soft.lg,
    shadowCta: '0 0 0 2px #A16207, 0 4px 12px rgba(15,30,77,0.20)',
  },

  // 16. NOCTURNAL-OLED
  {
    id: 'nocturnal-oled',
    name: 'OLED Dark',
    subtitle: 'Night-mode',
    category: 'nocturnal',
    description: 'Night-mode, low-light, OLED-friendly.',
    primary: '#2B4A9F',
    primaryDeep: '#1e3575',
    primaryLight: '#3B5DC2',
    primarySoft: '#1A1F35',
    accent: '#0D9488',
    accentSoft: '#0F2D2A',
    bg: '#000000',
    surface: '#0A0E27',
    surfaceMuted: '#121530',
    surfaceInset: '#1A1F3F',
    border: '#1F2547',
    borderSoft: '#161A33',
    textStrong: '#FFFFFF',
    text: '#E5E7EB',
    textMuted: '#9CA3AF',
    textFaint: '#6B7280',
    fontDisplay: "'Inter Tight', 'Inter', sans-serif",
    fontBody: "'Inter', system-ui, sans-serif",
    fontMono: "'JetBrains Mono', monospace",
    displayWeight: 700,
    displayTrack: '-0.02em',
    bodyWeight: 400,
    bodyTrack: '0em',
    scale: 1,
    radiusSm: 8,
    radiusMd: 10,
    radiusLg: 12,
    shadowSoft: SHADOWS.glow.sm,
    shadowMd: SHADOWS.glow.md,
    shadowLg: SHADOWS.glow.lg,
    shadowCta: '0 0 0 1px #2B4A9F, 0 4px 16px rgba(43,74,159,0.40)',
    isDark: true,
  },

  // 17. NOCTURNAL-CYBERPUNK
  {
    id: 'nocturnal-cyberpunk',
    name: 'Cyberpunk',
    subtitle: 'Tech noir',
    category: 'nocturnal',
    description: 'Sci-fi, terminal HUD, tech noir, gaming.',
    primary: '#00FFFF',
    primaryDeep: '#00CCCC',
    primaryLight: '#66FFFF',
    primarySoft: '#0D1A1A',
    accent: '#FF00FF',
    accentSoft: '#1A0D1A',
    bg: '#0D0D0D',
    surface: '#141414',
    surfaceMuted: '#1A1A1A',
    surfaceInset: '#222222',
    border: '#2A2A2A',
    borderSoft: '#1F1F1F',
    textStrong: '#00FFFF',
    text: '#E5E5E5',
    textMuted: '#A3A3A3',
    textFaint: '#737373',
    fontDisplay: "'JetBrains Mono', monospace",
    fontBody: "'Inter', system-ui, sans-serif",
    fontMono: "'JetBrains Mono', monospace",
    displayWeight: 700,
    displayTrack: '0em',
    bodyWeight: 400,
    bodyTrack: '0em',
    displayUpper: true,
    scale: 0.98,
    radiusSm: 2,
    radiusMd: 4,
    radiusLg: 4,
    shadowSoft: '0 0 0 1px #00FFFF40',
    shadowMd: '0 0 12px #00FFFF40',
    shadowLg: '0 0 24px #00FFFF60',
    shadowCta: '0 0 0 1px #00FFFF, 0 0 20px #00FFFF',
    isDark: true,
  },

  // 18. MINIMAL-SUMMIT (legacy)
  {
    id: 'minimal-summit',
    name: 'Summit',
    subtitle: 'Azul alpino',
    category: 'minimal',
    description: 'Alpine cumbre, autoridad serena (legacy default).',
    primary: '#1E40AF',
    primaryDeep: '#1E3A8A',
    primaryLight: '#3B82F6',
    primarySoft: '#EEF2FF',
    accent: '#60A5FA',
    accentSoft: '#DBEAFE',
    bg: '#F5F5F5',
    surface: '#FFFFFF',
    surfaceMuted: '#FAFAFA',
    surfaceInset: '#F0F0F0',
    border: '#E5E5E5',
    borderSoft: '#EDEDED',
    textStrong: '#171717',
    text: '#262626',
    textMuted: '#525252',
    textFaint: '#737373',
    fontDisplay: "'Instrument Serif', Georgia, serif",
    fontBody: "'Inter', system-ui, sans-serif",
    fontMono: "'JetBrains Mono', monospace",
    displayWeight: 400,
    displayTrack: '-0.025em',
    bodyWeight: 400,
    bodyTrack: '0em',
    scale: 1,
    radiusSm: 8,
    radiusMd: 10,
    radiusLg: 12,
    shadowSoft: SHADOWS.soft.sm,
    shadowMd: SHADOWS.soft.md,
    shadowLg: SHADOWS.soft.lg,
    shadowCta: '0 4px 12px rgba(30,64,175,0.25)',
  },

  // 19. LIQUID-GLASS
  {
    id: 'liquid-glass',
    name: 'Liquid Glass',
    subtitle: 'Iridescent premium',
    category: 'minimal',
    description: 'Flowing, fluid, chromatic aberration, premium SaaS.',
    primary: '#1e3575',
    primaryDeep: '#0F1E4D',
    primaryLight: '#6366F1',
    primarySoft: '#EEF2FF',
    accent: '#EC4899',
    accentSoft: '#FCE7F3',
    bg: '#F5F3FF',
    surface: '#FFFFFFEE',
    surfaceMuted: '#F3F0FFCC',
    surfaceInset: '#E8E2FF99',
    border: '#DDD6FE',
    borderSoft: '#EDE9FE',
    textStrong: '#1E1B4B',
    text: '#312E81',
    textMuted: '#6366F1',
    textFaint: '#A5B4FC',
    fontDisplay: "'Manrope', system-ui, sans-serif",
    fontBody: "'Manrope', system-ui, sans-serif",
    fontMono: "'JetBrains Mono', monospace",
    displayWeight: 700,
    displayTrack: '-0.025em',
    bodyWeight: 400,
    bodyTrack: '0em',
    scale: 1,
    radiusSm: 12,
    radiusMd: 14,
    radiusLg: 18,
    shadowSoft: '0 1px 4px rgba(99,102,241,0.10)',
    shadowMd: '0 8px 24px rgba(99,102,241,0.18)',
    shadowLg: '0 24px 60px rgba(99,102,241,0.25)',
    shadowCta: '0 8px 32px rgba(236,72,153,0.40), 0 0 0 1px rgba(255,255,255,0.6)',
  },
];

// ────────────────────────────── APPLY THEME ──────────────────────────────
const STORAGE_KEY = 'tv-theme';

/**
 * La tinta legible sobre un color de fondo: casi negro o blanco, la que mas contraste de.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * POR QUE EXISTE
 *
 * `--color-on-primary` estaba declarado UNA vez en `theme.css` con el casi negro que va
 * sobre lima, y `applyTheme` reescribia `--color-primary` en cada tema SIN reescribir su
 * tinta. Resultado medido: en 15 de los 20 temas se pintaba texto casi negro sobre azul
 * marino, sobre morado o sobre negro. Ilegible.
 *
 * Y NO era solo la bolita del calendario: `var(--color-on-primary)` esta en el boton de
 * crear sesion, en la rejilla del mes, en el avatar de la barra superior y en media docena
 * de sitios mas. Todos rotos en los mismos 15 temas.
 *
 * Se elige la MEJOR de las dos midiendo el contraste real, no por un umbral de bulto: en
 * los tonos medios (azul #0080FF, verde #228B22) el punto de cruce cae donde una regla
 * aproximada se equivoca, y ahi es justo donde mas importa acertar.
 *
 * DOS TEMAS NO LLEGAN A 4,5:1 CON NINGUNA DE LAS DOS, y se dice en vez de esconderlo:
 * `data-heatmap` (#0080FF, 3,80:1 con blanco) y `nature-trail` (#228B22, 4,39:1). Eso no
 * se arregla aqui: se arregla oscureciendo esos dos primarios, que es una decision de
 * paleta. `tinta-legible-en-los-temas.test.ts` los tiene declarados uno a uno, asi que si
 * aparece un tercero sale rojo con su nombre.
 */
export function tintaSobre(colorHex: string): string {
  const hex = colorHex.trim().replace('#', '');
  const completo =
    hex.length === 3
      ? hex
          .split('')
          .map((c) => c + c)
          .join('')
      : hex;
  if (completo.length < 6) return '#1a1c1d';

  // Luminancia relativa WCAG: hay que linealizar cada canal antes de pesarlo.
  const canal = (i: number) => {
    const v = Number.parseInt(completo.slice(i * 2, i * 2 + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const luminancia = 0.2126 * canal(0) + 0.7152 * canal(1) + 0.0722 * canal(2);

  // Contraste WCAG contra las dos tintas de marca: el casi negro de siempre (el que va
  // sobre lima y no se toca) y el blanco. Gana la que mas contraste de.
  const razon = (otra: number) =>
    (Math.max(luminancia, otra) + 0.05) / (Math.min(luminancia, otra) + 0.05);
  const LUM_CASI_NEGRO = 0.0119; // luminancia de #1a1c1d
  const LUM_BLANCO = 1;
  return razon(LUM_CASI_NEGRO) >= razon(LUM_BLANCO) ? '#1a1c1d' : '#ffffff';
}

export function applyTheme(theme: TvTheme): void {
  if (typeof document === 'undefined') return;
  const r = document.documentElement.style;

  // Brand
  r.setProperty('--color-primary', theme.primary);
  r.setProperty('--color-primary-deep', theme.primaryDeep);
  r.setProperty('--color-primary-light', theme.primaryLight);
  r.setProperty('--color-primary-soft', theme.primarySoft);
  r.setProperty('--color-primary-accent', theme.accent);
  // LA TINTA VIAJA CON SU FONDO. Faltaba esta linea, y por eso 15 de los 20 temas
  // pintaban texto casi negro sobre azul marino o sobre negro.
  r.setProperty('--color-on-primary', tintaSobre(theme.primary));
  r.setProperty('--color-accent', theme.accent);
  r.setProperty('--color-accent-soft', theme.accentSoft);

  // Surfaces
  r.setProperty('--color-bg', theme.bg);
  r.setProperty('--color-surface', theme.surface);
  r.setProperty('--color-surface-muted', theme.surfaceMuted);
  r.setProperty('--color-surface-inset', theme.surfaceInset);

  // Borders
  r.setProperty('--color-border', theme.border);
  r.setProperty('--color-border-soft', theme.borderSoft);

  // Text
  r.setProperty('--color-text-strong', theme.textStrong);
  r.setProperty('--color-text', theme.text);
  r.setProperty('--color-text-muted', theme.textMuted);
  r.setProperty('--color-text-faint', theme.textFaint);

  // Typography
  r.setProperty('--font-display', theme.fontDisplay);
  r.setProperty('--font-body', theme.fontBody);
  r.setProperty('--font-mono', theme.fontMono);
  r.setProperty('--display-weight', String(theme.displayWeight));
  r.setProperty('--display-track', theme.displayTrack);
  r.setProperty('--body-weight', String(theme.bodyWeight));
  r.setProperty('--body-track', theme.bodyTrack);
  r.setProperty('--display-transform', theme.displayUpper ? 'uppercase' : 'none');
  r.setProperty('--scale', String(theme.scale));

  // Radii
  r.setProperty('--radius-sm', `${theme.radiusSm}px`);
  r.setProperty('--radius-md', `${theme.radiusMd}px`);
  r.setProperty('--radius-lg', `${theme.radiusLg}px`);
  r.setProperty('--radius-xl', `${Math.round(theme.radiusLg * 1.4)}px`);

  // Shadows
  r.setProperty('--shadow-sm', theme.shadowSoft);
  r.setProperty('--shadow-md', theme.shadowMd);
  r.setProperty('--shadow-lg', theme.shadowLg);
  r.setProperty('--shadow-cta', theme.shadowCta);

  document.documentElement.setAttribute('data-theme', theme.id);
  document.documentElement.setAttribute('data-theme-dark', theme.isDark ? 'true' : 'false');
  document.documentElement.style.colorScheme = theme.isDark ? 'dark' : 'light';

  try {
    localStorage.setItem(STORAGE_KEY, theme.id);
  } catch {
    /* ignore */
  }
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

export const TV_THEME_CATEGORIES: { id: TvCategory; label: string }[] = [
  { id: 'signature', label: 'Signature' },
  { id: 'athletic', label: 'Athletic' },
  { id: 'data', label: 'Data' },
  { id: 'nature', label: 'Nature' },
  { id: 'premium', label: 'Premium' },
  { id: 'nocturnal', label: 'Nocturnal' },
  { id: 'minimal', label: 'Minimal' },
];
