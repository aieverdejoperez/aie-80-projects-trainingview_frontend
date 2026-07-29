// SPORTS CATALOG — lista de deportes que el onboarding ofrece al atleta.
// Iconos = ilustraciones custom (SportIcon) con lucide-react de respaldo.
//
// AQUÍ NO HAY COLOR, y es deliberado. El color de un deporte es dato del backend
// (`sports_catalog.sports.color_hex` → `colorHex`) y se resuelve con
// `sportColor()` de `@/shared/sports-catalog`. Esta lista tenía un campo `cssVar`
// que apuntaba a una segunda paleta escrita a mano en theme.css y contradecía a la
// del catálogo (running verde aquí, naranja en la base de datos); nadie lo leía, así
// que se retiró con los tokens. Si alguna pantalla del onboarding necesita teñir un
// deporte, el color sale del catálogo o es NEUTRAL_SPORT_COLOR — nunca el de otro
// deporte.
//
// ⚠️ DEUDA CONOCIDA, fuera del alcance de este archivo: esta lista está cableada en
// el frontend y NO coincide con el catálogo real. Ver la nota al pie.
//
// Spec UIUX §8.3 + Q&A old.

import type { SportSlug } from '@/features/onboarding/api/contracts';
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

export interface SportEntry {
  slug: SportSlug;
  icon: LucideIcon;
  /** Modalidades específicas — se muestran al elegir como deporte primario. */
  modalities: ReadonlyArray<{ id: string; labelKey: string }>;
}

export const SPORTS_CATALOG: ReadonlyArray<SportEntry> = [
  {
    slug: 'swimming',
    icon: Waves,
    modalities: [
      { id: 'pool', labelKey: 'modality_pool' },
      { id: 'open_water', labelKey: 'modality_open_water' },
    ],
  },
  {
    slug: 'cycling',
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
    icon: Footprints,
    modalities: [
      { id: 'road', labelKey: 'modality_road' },
      { id: 'track', labelKey: 'modality_track' },
      { id: 'treadmill', labelKey: 'modality_treadmill' },
    ],
  },
  {
    slug: 'strength',
    icon: Dumbbell,
    modalities: [
      { id: 'gym', labelKey: 'modality_gym' },
      { id: 'home', labelKey: 'modality_home' },
      { id: 'crossfit', labelKey: 'modality_crossfit' },
    ],
  },
  {
    slug: 'triathlon',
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
    icon: Mountain,
    modalities: [
      { id: 'short', labelKey: 'modality_short' },
      { id: 'ultra', labelKey: 'modality_ultra' },
    ],
  },
  {
    slug: 'kayak',
    icon: Sailboat,
    modalities: [
      { id: 'flat', labelKey: 'modality_flat' },
      { id: 'sea', labelKey: 'modality_sea' },
    ],
  },
  {
    slug: 'hiking',
    icon: Compass,
    modalities: [{ id: 'general', labelKey: 'modality_general' }],
  },
];

export function getSport(slug: SportSlug): SportEntry {
  const entry = SPORTS_CATALOG.find((s) => s.slug === slug);
  if (!entry) throw new Error(`Unknown sport slug: ${slug}`);
  return entry;
}

// ── DEUDA: esta lista no es el catálogo ────────────────────────────────────────
//
// Los ocho `slug` de arriba se escribieron en el frontend antes de que existiera
// `GET /api/v1/sports-catalog/sports`, y hoy divergen del catálogo real:
//
//   · `hiking` NO existe en el catálogo (ni en los fixtures MSW ni en beta).
//   · El catálogo real sirve `ciclismo-indoor` como DEPORTE; aquí es una modalidad
//     de `cycling`.
//   · Los `code` reales están en español (`natacion`, `gimnasio`, `trailrunning`,
//     `piraguismo`, `triatlon`); estos slugs están en inglés, así que sólo `running`
//     casa por igualdad de code contra beta. Los fixtures MSW sí usan los ingleses.
//   · Las `modalities` de cada entrada tampoco salen de
//     `GET /sports-catalog/disciplines`: son literales con `labelKey` de i18n.
//
// Es una duplicación mayor que la de los colores y se decide aparte: unificarla
// implica que el onboarding pase a listar deportes del catálogo, con lo que arrastra
// i18n de nombres, el mapa de iconos y el contrato de `SportSlug`.
