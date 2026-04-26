// SPORTS CATALOG — 8 deportes activos R004 onboarding atleta.
// Color hex sólo se referencia vía CSS var (--color-sport-*) en globals.css para cumplir
// theme-token compliance vinculante. Iconos = lucide-react.
//
// Spec UIUX §8.3 + Q&A old (los 8 deportes canónicos del MVP).

import type { LucideIcon } from 'lucide-react';
import {
  Bike,
  Compass,
  Dumbbell,
  Footprints,
  Mountain,
  Sailboat,
  Triangle,
  Waves,
} from 'lucide-react';
import type { SportSlug } from '@/lib/api/contracts/onboarding.contract';

export interface SportEntry {
  slug: SportSlug;
  /** Para uso en clases Tailwind: `[--sport-color:var(--color-sport-running)]` */
  cssVar: string;
  icon: LucideIcon;
  /** Modalidades específicas — se muestran al elegir como deporte primario. */
  modalities: ReadonlyArray<{ id: string; labelKey: string }>;
}

export const SPORTS_CATALOG: ReadonlyArray<SportEntry> = [
  {
    slug: 'swimming',
    cssVar: 'var(--color-sport-swimming)',
    icon: Waves,
    modalities: [
      { id: 'pool', labelKey: 'modality_pool' },
      { id: 'open_water', labelKey: 'modality_open_water' },
    ],
  },
  {
    slug: 'cycling',
    cssVar: 'var(--color-sport-cycling)',
    icon: Bike,
    modalities: [
      { id: 'road', labelKey: 'modality_road' },
      { id: 'mtb', labelKey: 'modality_mtb' },
      { id: 'gravel', labelKey: 'modality_gravel' },
      { id: 'indoor', labelKey: 'modality_indoor' },
    ],
  },
  {
    slug: 'running',
    cssVar: 'var(--color-sport-running)',
    icon: Footprints,
    modalities: [
      { id: 'road', labelKey: 'modality_road' },
      { id: 'track', labelKey: 'modality_track' },
      { id: 'treadmill', labelKey: 'modality_treadmill' },
    ],
  },
  {
    slug: 'strength',
    cssVar: 'var(--color-sport-strength)',
    icon: Dumbbell,
    modalities: [
      { id: 'gym', labelKey: 'modality_gym' },
      { id: 'home', labelKey: 'modality_home' },
      { id: 'crossfit', labelKey: 'modality_crossfit' },
    ],
  },
  {
    slug: 'triathlon',
    cssVar: 'var(--color-sport-triathlon)',
    icon: Triangle,
    modalities: [
      { id: 'sprint', labelKey: 'modality_sprint' },
      { id: 'olympic', labelKey: 'modality_olympic' },
      { id: 'half', labelKey: 'modality_half' },
      { id: 'full', labelKey: 'modality_full' },
    ],
  },
  {
    slug: 'trail',
    cssVar: 'var(--color-sport-trail)',
    icon: Mountain,
    modalities: [
      { id: 'short', labelKey: 'modality_short' },
      { id: 'ultra', labelKey: 'modality_ultra' },
    ],
  },
  {
    slug: 'kayak',
    // No tenemos var dedicada — reusamos info color (cyan) que cuadra visualmente.
    cssVar: 'var(--color-info)',
    icon: Sailboat,
    modalities: [
      { id: 'flat', labelKey: 'modality_flat' },
      { id: 'sea', labelKey: 'modality_sea' },
    ],
  },
  {
    slug: 'hiking',
    cssVar: 'var(--color-sport-climbing)',
    icon: Compass,
    modalities: [{ id: 'general', labelKey: 'modality_general' }],
  },
];

export function getSport(slug: SportSlug): SportEntry {
  const entry = SPORTS_CATALOG.find((s) => s.slug === slug);
  if (!entry) throw new Error(`Unknown sport slug: ${slug}`);
  return entry;
}
