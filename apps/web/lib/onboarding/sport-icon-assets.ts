/**
 * @fileoverview Sport-icon registry — fuente única de verdad para mapear actividades
 * a sus iconos custom multicolor (ilustración flat-sticker con paleta interna fija).
 *
 * Documentación completa del sistema en `frontend/docs/SPORT_ICONS.md`.
 *
 * **Contrato:**
 * - Para AÑADIR un icono nuevo: editar `CUSTOM_ICONS` (asset) + `ACTIVITY_TO_CUSTOM_ICON` (dispatch).
 * - Para REEMPLAZAR un icono: sobrescribir el `.svg` en `public/sport-icons/`. Sin tocar este archivo.
 * - Para PROPAGAR a sesiones del calendario: añadir `customSportIcon` al META correspondiente
 *   en `lib/data/calendar-utils.ts` (sólo si la sesión tiene un `ActivityType` específico, NO
 *   genérico — para evitar contagio cross-modalidad).
 *
 * **Pipeline canónico de generación** (resumen — detalle en SPORT_ICONS.md §2):
 *   ChatGPT PNG (square 1024, transparente) → Vectorizer.io (max 4-5 colores)
 *   → flatten Python (≤5 buckets canónicos) → drop en `public/sport-icons/<icon-id>.svg`
 *   → registrar en CUSTOM_ICONS y ACTIVITY_TO_CUSTOM_ICON.
 *
 * **NUNCA**:
 * - Usar `activity.mapsTo` para dispatch de iconos (varios `mapsTo` comparten valor).
 * - Asignar `customSportIcon` a un META genérico tipo `cycling` (contagia MTB, gravel, indoor).
 * - Teñir el icono con el color del deporte: el icono custom tiene paleta propia FIJA.
 *   El `colorHex` del catálogo tiñe el contenedor (borde/fondo), nunca el SVG.
 */

import type { SportSlug } from '@/features/onboarding/api/contracts';

/**
 * Registry: `icon-id` → ruta del asset SVG en `/public/sport-icons/`.
 *
 * Las claves son strings libres porque las modalidades (mtb, gravel, swim-pool) no son
 * SportSlug del contrato canónico. Si añades una modalidad nueva, NO añadas su slug al
 * Zod schema de SportSlug — usa una key string específica aquí.
 *
 * @example
 *   CUSTOM_ICONS['trail']      // SportSlug existente
 *   CUSTOM_ICONS['mtb']        // modalidad sin slug propio
 *   CUSTOM_ICONS['swim-pool']  // modalidad de swimming
 */
export const CUSTOM_ICONS: Record<string, string> = {
  trail: '/sport-icons/trail.svg',
  running: '/sport-icons/running.svg',
  cycling: '/sport-icons/cycling.svg',
  mtb: '/sport-icons/mtb.svg',
  'swim-pool': '/sport-icons/swim-pool.svg',
  kayak: '/sport-icons/kayak.svg',
  strength: '/sport-icons/strength.svg',
  triathlon: '/sport-icons/triathlon.svg',
  supplementation: '/sport-icons/supplementation.svg',
  alimentacion: '/sport-icons/alimentacion.svg',
};

/**
 * Comprueba si un `icon-id` tiene asset SVG custom disponible.
 *
 * @param id — icon-id a buscar (SportSlug, modalidad o ad-hoc)
 * @returns `true` si CUSTOM_ICONS tiene una entrada para ese id
 */
export function hasCustomIcon(id: string): boolean {
  return id in CUSTOM_ICONS;
}

/**
 * Alias tipado para consumidores que solo trabajan con `SportSlug` (e.g., el chip de
 * onboarding). Resuelve al mismo registry pero garantiza al compilador TS que las claves
 * usadas son `SportSlug` válidos del contrato Zod.
 *
 * @internal — no exportar a consumidores externos. Los usuarios públicos del registry
 * deberían usar `CUSTOM_ICONS` directamente.
 */
export const SPORT_CUSTOM_ICONS = CUSTOM_ICONS as Partial<Record<SportSlug, string>>;

/**
 * Registry: `CatalogActivity.id` → `icon-id` concreto del registry CUSTOM_ICONS.
 *
 * Usado por el catálogo de actividades (`lib/data/activities-catalog.ts`) y consumidores
 * que necesiten dispatch por actividad específica.
 *
 * **REGLA CRÍTICA:** NO usar `activity.mapsTo` para este dispatch. Varias actividades
 * comparten `mapsTo` pero deben tener iconos distintos.
 *
 * Casos donde el dispatch por `mapsTo` falla:
 * - `sp-cycling` (Ciclismo ruta), `sp-mtb` (MTB), `sp-gravel`, `sp-indoor-cycling`
 *   → todos `mapsTo: 'cycling'` pero icono distinto cada uno (o solo algunos custom).
 * - `sp-ski-fondo` → `mapsTo: 'running'` pero NO debe mostrar el icono de running.
 * - `sp-swim-pool`, `sp-swim-open`, `sp-kayak`, `sp-surf` → todos `mapsTo: 'swimming'`.
 *
 * @example
 *   ACTIVITY_TO_CUSTOM_ICON['sp-cycling']  // 'cycling' (ciclismo ruta)
 *   ACTIVITY_TO_CUSTOM_ICON['sp-mtb']      // 'mtb' (modalidad distinta)
 *   ACTIVITY_TO_CUSTOM_ICON['sp-gravel']   // undefined (sin icono custom todavía)
 */
export const ACTIVITY_TO_CUSTOM_ICON: Record<string, string> = {
  'sp-running': 'running',
  'sp-trail': 'trail',
  'sp-cycling': 'cycling',
  'sp-mtb': 'mtb',
  'sp-swim-pool': 'swim-pool',
  'sp-kayak': 'kayak',
  'hf-strength': 'strength',
  'sp-triathlon': 'triathlon',
  'nu-session': 'supplementation',
  'nu-plan': 'alimentacion',
};

/**
 * Lookup: dado el id de una actividad del catálogo, devuelve el icon-id custom (si existe)
 * o `undefined` (en cuyo caso el consumidor debería caer en el lucide fallback).
 *
 * @param activityId — id de `CatalogActivity` (e.g., `'sp-running'`, `'nu-plan'`)
 * @returns icon-id de `CUSTOM_ICONS` o `undefined` si la actividad no tiene icono custom
 *
 * @example
 *   getActivityCustomIcon('sp-trail')   // 'trail'
 *   getActivityCustomIcon('sp-gravel')  // undefined (sin icono custom)
 *
 *   // Patrón típico en consumidor:
 *   <ActivityIcon
 *     icon={activity.icon}                          // lucide fallback
 *     customSportIcon={getActivityCustomIcon(activity.id)}  // custom override
 *     fill
 *   />
 */
export function getActivityCustomIcon(activityId: string): string | undefined {
  return ACTIVITY_TO_CUSTOM_ICON[activityId];
}
