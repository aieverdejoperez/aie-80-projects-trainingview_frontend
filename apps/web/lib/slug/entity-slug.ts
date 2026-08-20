// entity-slug.ts — Estándar unificado de slugs e identificadores cortos
// (Linear / Notion standard) para temporadas, atletas, grupos y sesiones.
//
// Formato canónico: `[nombre-slugificado]-[sufijo-hash-6]`.
// Regla determinista SDD: El hash siempre se extrae de lo que está después del
// ÚLTIMO guion `-` (o el slug completo si no contiene guiones).

/** Longitud por defecto del sufijo hash extraído del ID (6 caracteres alfanuméricos). */
export const DEFAULT_HASH_LENGTH = 6;

/** Longitud máxima de la parte de texto del slug para evitar URLs excesivas. */
export const MAX_SLUG_NAME_LENGTH = 48;

/**
 * Normaliza y slugifica un nombre de entidad:
 * - Sin acentos ni diacríticos (NFD: ñ→n, á→a).
 * - Minúsculas.
 * - Símbolos y espacios reemplazados por guiones únicos.
 * - Sin guiones iniciales ni finales.
 */
export function slugify(name: string): string {
  if (!name) return '';
  return (
    name
      .normalize('NFD')
      // biome-ignore lint/suspicious/noMisleadingCharacterClass: borra diacríticos combinantes tras NFD
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
  );
}

/**
 * Extrae los últimos N caracteres alfanuméricos de un identificador (UUID, mock o string).
 */
export function idSuffix(id: string, length = DEFAULT_HASH_LENGTH): string {
  if (!id) return '';
  const alnum = id.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
  return alnum.length >= length ? alnum.slice(-length) : alnum;
}

/**
 * Recorta la parte de nombre a MAX_SLUG_NAME_LENGTH respetando límites de palabras.
 */
export function truncateSlugName(base: string, maxLen = MAX_SLUG_NAME_LENGTH): string {
  if (base.length <= maxLen) return base;
  const cut = base.slice(0, maxLen);
  const lastHyphen = cut.lastIndexOf('-');
  return (lastHyphen > 0 ? cut.slice(0, lastHyphen) : cut).replace(/-+$/g, '');
}

/**
 * REGLA DETERMINISTA SDD:
 * Extrae el hash identificador de un slug tomando todo lo que está después del
 * ÚLTIMO guion `-`. Si el string no contiene guiones, toma el string entero.
 *
 * Ejemplos:
 * - 'marc-vidal-6e9063' → '6e9063'
 * - 'pre-temporada-sub-3-triatlon-6e9063' → '6e9063' (ignora los guiones del nombre)
 * - '6e9063' → '6e9063'
 * - 'ath_marc_vidal' → 'ath_marc_vidal' (sin guiones)
 */
export function extractSlugHash(slug: string): string {
  if (!slug) return '';
  const trimmed = slug.trim().toLowerCase();
  const lastHyphenIndex = trimmed.lastIndexOf('-');
  return lastHyphenIndex >= 0 ? trimmed.slice(lastHyphenIndex + 1) : trimmed;
}

/**
 * Construye el slug canónico de una entidad: `nombre-hash`.
 * Si el nombre no está presente o queda vacío, devuelve únicamente el hash.
 */
export function buildEntitySlug(
  entity: { id: string; name?: string | null },
  hashLen = DEFAULT_HASH_LENGTH,
): string {
  const suffix = idSuffix(entity.id, hashLen);
  if (!entity.name || !entity.name.trim()) {
    return suffix;
  }
  const base = truncateSlugName(slugify(entity.name));
  return base ? `${base}-${suffix}` : suffix;
}

/**
 * Comprueba si un identificador real (UUID o similar) coincide con un slug o hash.
 * Acepta coincidencia exacta de ID, coincidencia de sufijo o slug canónico terminado en sufijo.
 */
export function isEntityMatchSlug(
  entityId: string,
  slugOrId: string,
  hashLen = DEFAULT_HASH_LENGTH,
): boolean {
  if (!entityId || !slugOrId) return false;
  const rawId = entityId.toLowerCase();
  const rawTarget = slugOrId.trim().toLowerCase();

  // 1. Coincidencia exacta de ID completo
  if (rawId === rawTarget) return true;

  // 2. Coincidencia por sufijo hash
  const entitySuffix = idSuffix(rawId, hashLen);
  const targetHash = extractSlugHash(rawTarget);

  if (entitySuffix && targetHash && entitySuffix === targetHash) {
    return true;
  }

  // 3. El slug termina en `-suffix`
  if (entitySuffix && rawTarget.endsWith(`-${entitySuffix}`)) {
    return true;
  }

  return false;
}

/**
 * Resuelve el ID real de una entidad a partir de un slug o hash contra una lista de candidatas.
 * Devuelve el ID de la entidad coincidente o `null` si no hay coincidencias o si hay ambigüedad.
 */
export function resolveEntityIdFromSlug<T extends { id: string }>(
  slug: string,
  candidates: ReadonlyArray<T>,
  hashLen = DEFAULT_HASH_LENGTH,
): string | null {
  if (!slug || !slug.trim()) return null;
  const s = slug.trim().toLowerCase();

  // Búsqueda directa por ID completo primero
  const exactMatch = candidates.find((c) => c.id.toLowerCase() === s);
  if (exactMatch) return exactMatch.id;

  // Búsqueda por coincidencia de slug/hash
  const matches = candidates.filter((c) => isEntityMatchSlug(c.id, s, hashLen));
  return matches.length === 1 ? (matches[0]?.id ?? null) : null;
}
