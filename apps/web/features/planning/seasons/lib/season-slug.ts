// Slug de TEMPORADA para las URLs de la sección /season/<seasonSlug>/… —
// entidad vertebradora de toda la sección (decisión Carles 2026-07-02).
//
// Patrón híbrido: `slugify(nombre)` + '-' + sufijo corto del id (últimos
// SEASON_ID_SUFFIX_LEN chars alfanuméricos). La RESOLUCIÓN es SOLO por el
// sufijo de id → renombrar la temporada NO rompe URLs (el layout del segmento
// canonicaliza el slug stale con router.replace).
//
// Ej: { id: 'plan_mc41k2_9le1x', name: 'Planning anual triatlón 2026' }
//   → 'planning-anual-triatlon-2026-k29le1x'.slice…  (sufijo 'k29le1x'→6 chars)

/** Token literal del segmento dinámico en los templates de ROUTES/PATHS. */
export const SEASON_SLUG_TOKEN = '[seasonSlug]';

/** Longitud del sufijo de id (rango acordado 4-6; usamos 6 para minimizar colisiones). */
const SEASON_ID_SUFFIX_LEN = 6;

/**
 * Tope de la parte de NOMBRE del slug (el sufijo de id nunca se recorta — la
 * resolución depende de él). Acota el largo total de la URL: el slug convive
 * con locale + sub-rutas (p.ej. `/es/season/<slug>/sessions/editor`) y con
 * cualquier segmento/query que se añada en el futuro, así que el nombre no
 * puede crecer libre con lo que escriba el usuario. 48 + 1 + 6 = slug ≤ 55.
 */
const SEASON_SLUG_NAME_MAX = 48;

/** Recorta la parte de nombre a SEASON_SLUG_NAME_MAX sin dejar palabras a medias. */
function truncateSlugName(base: string): string {
  if (base.length <= SEASON_SLUG_NAME_MAX) return base;
  const cut = base.slice(0, SEASON_SLUG_NAME_MAX);
  // Retrocede hasta el último guion para no cortar una palabra por la mitad.
  const lastHyphen = cut.lastIndexOf('-');
  return (lastHyphen > 0 ? cut.slice(0, lastHyphen) : cut).replace(/-+$/g, '');
}

/** Sub-rutas conocidas de la sección season (para distinguir slug de subpath). */
const SEASON_SUBPATH_ROOTS = [
  'programming',
  'calendar',
  'activities',
  'sessions',
  'library',
  'plan',
  'seasons',
  'performance',
  'my-team',
  'my-coaches',
] as const;

/** slugify sin acentos (ñ→n via NFD), lowercase, palabras unidas por guiones. */
function slugifyName(name: string): string {
  return (
    name
      .normalize('NFD')
      // biome-ignore lint/suspicious/noMisleadingCharacterClass: borra los diacríticos combinantes (U+0300–U+036F) tras NFD; el rango es intencional
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
  );
}

/** Sufijo estable del id: últimos N chars alfanuméricos, lowercase. */
function idSuffix(id: string): string {
  const alnum = id.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
  return alnum.slice(-SEASON_ID_SUFFIX_LEN) || id.toLowerCase();
}

/** Construye el slug canónico de una temporada: nombre slugificado + sufijo de id. */
export function buildSeasonSlug(season: { id: string; name: string }): string {
  const base = truncateSlugName(slugifyName(season.name));
  const suffix = idSuffix(season.id);
  return base ? `${base}-${suffix}` : suffix;
}

/**
 * Resuelve el id de temporada desde un slug. Matchea SOLO por el sufijo de id
 * (el nombre puede estar stale tras un rename); tolera un slug que sea solo el
 * sufijo. Devuelve null si no matchea ninguna temporada o si el sufijo es
 * ambiguo (>1 candidata).
 */
export function resolveSeasonIdFromSlug(
  slug: string,
  available: ReadonlyArray<{ id: string }>,
): string | null {
  const s = slug.toLowerCase();
  const candidates = available.filter((p) => {
    const suffix = idSuffix(p.id);
    return s === suffix || s.endsWith(`-${suffix}`);
  });
  return candidates.length === 1 ? (candidates[0]?.id ?? null) : null;
}

/** Interpola el slug en un template de ROUTES que contiene `[seasonSlug]`. */
export function withSeasonSlug(pathTemplate: string, slug: string): string {
  return pathTemplate.replace(SEASON_SLUG_TOKEN, slug);
}

/**
 * Sustituye el segmento de slug de un pathname `/…/season/<slug>/…` por otro,
 * preservando locale y sub-ruta. Si el pathname no tiene segmento de slug,
 * lo devuelve intacto.
 */
export function replaceSeasonSlugInPathname(pathname: string, newSlug: string): string {
  const segments = pathname.split('/');
  const seasonIdx = segments.indexOf('season');
  if (seasonIdx < 0 || seasonIdx + 1 >= segments.length) return pathname;
  segments[seasonIdx + 1] = newSlug;
  return segments.join('/');
}

/** Sustituye el slug conservando la query string actual. */
export function replaceSeasonSlugInUrl(pathname: string, newSlug: string, search: string): string {
  const canonicalPathname = replaceSeasonSlugInPathname(pathname, newSlug);
  const normalizedSearch = search.replace(/^\?/, '');
  return normalizedSearch ? `${canonicalPathname}?${normalizedSearch}` : canonicalPathname;
}

/**
 * Extrae la sub-ruta de la sección season de un pathname (con o sin locale,
 * con o sin slug): '/es/season/<slug>/calendar' → 'calendar' ·
 * '/es/season/sessions/editor' (legacy sin slug) → 'sessions/editor'.
 * Devuelve null si el pathname no está dentro de la sección o no tiene sub-ruta.
 */
export function extractSeasonSubpath(pathname: string): string | null {
  const segments = pathname.split('/').filter(Boolean);
  const seasonIdx = segments.indexOf('season');
  if (seasonIdx < 0) return null;
  const rest = segments.slice(seasonIdx + 1);
  if (rest.length === 0) return null;
  // Legacy sin slug: el primer segmento ya es una sub-ruta conocida.
  if ((SEASON_SUBPATH_ROOTS as readonly string[]).includes(rest[0]!)) {
    return rest.join('/');
  }
  // Con slug: la sub-ruta empieza tras el slug.
  return rest.length > 1 ? rest.slice(1).join('/') : null;
}
