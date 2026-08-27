// PRESENTACIÓN de un deporte del catálogo: qué icono lo dibuja y de qué color.
//
// Reparto de responsabilidades (decisión de producto 2026-07-28):
//
//   · El ICONO es del FRONTEND y es estático. El set de pictogramas
//     (`shared/ui/primitives/sport-glyph`) sale 1:1 del Figma y no lo sirve nadie por
//     API. Aquí solo vive la correspondencia `code` del catálogo → nombre de glyph.
//   · El COLOR es del BACKEND. Llega en `colorHex` del propio catálogo y el FE se
//     limita a teñir el SVG con él (los glyphs son monocromos de línea sobre
//     `currentColor`, así que teñirlos es poner un color en el contenedor).
//
// REGLA QUE ESTE MÓDULO EXISTE PARA SOSTENER: un deporte que el FE no reconoce se
// pinta NEUTRO — glyph genérico y gris de texto —, nunca con la identidad de otro
// deporte. Antes de esto los mapas caían a `?? Waves` y `?? 'running'`, de modo que
// TODO deporte fuera del mapa salía disfrazado de natación o de running. Un deporte
// sin identidad visual es un defecto menor; un deporte disfrazado de otro es una
// mentira que el usuario no puede detectar.

import { DEFAULT_SPORT_COLORS } from '@/shared/design/tokens';
import type { SportGlyphName } from '@/shared/ui/primitives/sport-glyph';
import type { Sport } from './sports.contract';

/**
 * Color de un deporte del que no sabemos el color.
 *
 * Es `--color-text-strong`, el mismo con el que la app pinta el texto principal, y NO un
 * gris. Con `--color-text-muted` el pictograma quedaba prácticamente invisible: las
 * casillas y tarjetas donde vive son grises, así que un icono gris sobre fondo gris no se
 * distingue. Un deporte sin color asignado tiene que verse igual de bien que los demás;
 * lo que no tiene es identidad cromática propia, no visibilidad.
 *
 * Tiene que ser este token y no un negro literal: `textStrong` se resuelve a un tono casi
 * negro en los temas claros y a blanco en los oscuros (ver `lib/theme/themes.ts`), así que
 * el pictograma sigue contrastando en los 19 temas. Un negro fijo desaparecería en oscuro.
 *
 * Token, nunca un hex: lo exige `tokens:audit`.
 */
export const NEUTRAL_SPORT_COLOR = 'var(--color-text-strong)';

/**
 * `code` del catálogo → pictograma del set Figma. Mapa de PRESENTACIÓN: que un
 * deporte no esté aquí no lo excluye del producto, solo lo deja sin pictograma
 * propio. Ampliarlo es añadir una línea; nunca hace falta un fallback.
 *
 * Las claves están normalizadas (ver `normalizeSportCode`) porque el `code` real del
 * backend se deriva del nombre del deporte y llega con acentos y mayúsculas.
 */
const GLYPH_BY_SPORT_CODE: Record<string, SportGlyphName> = {
  // ── Los 8 codes CANÓNICOS, tal cual los sirve el catálogo ──────────────────
  // Decisión de producto 2026-07-28: el `code` canónico se deriva del nombre en
  // ESPAÑOL (`CatalogCode.Slugify`), no de la lista en inglés que el handbook
  // arrastraba del PRD. Estos ocho son los que devuelve hoy
  // GET /api/v1/sports-catalog/sports en beta. Cubrirlos todos no es opcional: lo
  // comprueba `sport-presentation.test.ts`.
  ciclismo: 'cycling',
  // Ciclismo indoor ES ciclismo hecho sobre rodillo, no una aproximación a otro
  // deporte: el pictograma de bici lo describe con precisión.
  'ciclismo-indoor': 'cycling',
  gimnasio: 'strength',
  natacion: 'swimming',
  piraguismo: 'kayak',
  running: 'running',
  trailrunning: 'trail',
  triatlon: 'triathlon',

  // ── Slugs en inglés — vocabulario de los fixtures MSW, no del catálogo real ──
  // Se conservan para que el modo mock siga pintando iconos. No son canónicos.
  swimming: 'swimming',
  trail: 'trail',
  cycling: 'cycling',
  strength: 'strength',
  triathlon: 'triathlon',
  kayak: 'kayak',
  // Kayak y canoa son deportes SEPARADOS en el catálogo, con color propio cada uno, y
  // hasta hoy compartían pictograma. Ya no: el de kayak dibuja una pala de doble hoja
  // (que es lo que define un kayak) y la canoa tiene el suyo, con casco abierto y pala
  // de una hoja. Ver el comentario de `canoe` en sport-glyph.tsx.
  canoe: 'canoe',
  canoa: 'canoe',

  // Un deporte que no esté aquí se pinta NEUTRO. No se le asigna un glyph
  // aproximado: disfrazar un deporte de otro es peor que dejarlo sin identidad.
};

/**
 * Normaliza un `code` del catálogo para buscarlo en los mapas de presentación.
 *
 * Réplica exacta de `CatalogCode.Slugify` del backend
 * (`src/Modules/SportsCatalog/Domain/Models/CatalogCode.cs`): NFD → fuera los
 * diacríticos → minúsculas → todo lo que no sea `[a-z0-9]` colapsa a un único guion →
 * trim de guiones. Al ser el mismo algoritmo, aplicarlo sobre un code que ya viene
 * del backend es idempotente, y además tolera que algún día llegue el nombre crudo
 * ("Natación") en vez del slug.
 */
export function normalizeSportCode(code: string | null | undefined): string {
  if (!code) return '';
  return code
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Pictograma de un deporte, o `undefined` si el FE no lo reconoce. `undefined` es una
 * respuesta legítima y los consumidores deben pintar entonces el icono genérico: NO
 * se sustituye por el glyph de otro deporte.
 */
export function sportGlyphForCode(code: string | null | undefined): SportGlyphName | undefined {
  return GLYPH_BY_SPORT_CODE[normalizeSportCode(code)];
}

/**
 * NOMBRE VISIBLE del deporte, en español.
 *
 * Existe porque el mismo mapa estaba escrito a mano DENTRO de una feature
 * (`features/athletes/components/athletes-container.tsx`, con seis entradas) y el muro
 * necesitaba lo mismo. El guard B1 prohíbe que una feature importe de otra, así que la
 * alternativa era una segunda copia — y dos copias del mismo diccionario se separan a la
 * primera corrección. Sube aquí, junto a `sportGlyphForCode`, que resuelve el problema
 * gemelo con el mismo `normalizeSportCode`.
 *
 * Se cubren los ocho codes canónicos (derivados del nombre en ESPAÑOL) y los alias en
 * inglés que viven en los fixtures MSW — que es justo lo que hacía que el muro pintara
 * «running · 5 jun» en una aplicación en español.
 *
 * Si el deporte no se reconoce se devuelve el texto recibido con la inicial en mayúscula,
 * NO un deporte aproximado: llamarle «Ciclismo» a algo que no lo es sería peor que
 * enseñar el nombre crudo.
 */
const LABEL_BY_SPORT_CODE: Record<string, string> = {
  // Canónicos (los ocho que sirve GET /api/v1/sports-catalog/sports).
  ciclismo: 'Ciclismo',
  'ciclismo-indoor': 'Ciclismo indoor',
  gimnasio: 'Gimnasio',
  natacion: 'Natación',
  piraguismo: 'Piragüismo',
  running: 'Carrera',
  trailrunning: 'Trail',
  triatlon: 'Triatlón',
  // Alias en inglés — vocabulario de los fixtures, no del catálogo.
  swimming: 'Natación',
  cycling: 'Ciclismo',
  trail: 'Trail',
  strength: 'Fuerza',
  triathlon: 'Triatlón',
  kayak: 'Kayak',
  canoe: 'Canoa',
  canoa: 'Canoa',
};

export function sportLabelForCode(code: string | null | undefined): string {
  if (!code) return '';
  const conocido = LABEL_BY_SPORT_CODE[normalizeSportCode(code)];
  if (conocido) return conocido;
  return code.charAt(0).toUpperCase() + code.slice(1);
}

/** Hex CSS válido: #rgb, #rgba, #rrggbb o #rrggbbaa. */
const HEX_RE = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

/**
 * Color con el que teñir el deporte. Devuelve el `colorHex` del catálogo si el
 * backend lo manda y es un hex válido; NEUTRO en cualquier otro caso — sin color,
 * con color nulo, o con una cadena que no es un color (que además no debe acabar
 * jamás en un `style` inline sin validar).
 */
export function sportColorFromHex(colorHex: string | null | undefined): string {
  if (!colorHex) return NEUTRAL_SPORT_COLOR;
  const value = colorHex.trim();
  return HEX_RE.test(value) ? value : NEUTRAL_SPORT_COLOR;
}

/** Atajo para el caso habitual: el color de un deporte del catálogo (o neutro si no hay). */
export function sportColor(sport: Pick<Sport, 'colorHex'> | null | undefined): string {
  return sportColorFromHex(sport?.colorHex);
}

export { DEFAULT_SPORT_COLORS };

export function defaultSportColor(sport: string | null | undefined): string {
  if (!sport) return NEUTRAL_SPORT_COLOR;
  return DEFAULT_SPORT_COLORS[sport.toLowerCase()] ?? NEUTRAL_SPORT_COLOR;
}

/** `true` si el color efectivo es el neutro (el deporte se pinta sin identidad propia). */
export function isNeutralSportColor(color: string): boolean {
  return color === NEUTRAL_SPORT_COLOR;
}
