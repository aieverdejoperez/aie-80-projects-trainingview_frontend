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

import type { SportGlyphName } from '@/shared/ui/primitives/sport-glyph';
import type { Sport } from './sports.contract';

/**
 * Color de un deporte del que no sabemos el color: el gris de texto de la marca.
 * Es un token, nunca un hex (lo exige `tokens:audit`).
 */
export const NEUTRAL_SPORT_COLOR = 'var(--color-text-muted)';

/**
 * `code` del catálogo → pictograma del set Figma. Mapa de PRESENTACIÓN: que un
 * deporte no esté aquí no lo excluye del producto, solo lo deja sin pictograma
 * propio. Ampliarlo es añadir una línea; nunca hace falta un fallback.
 *
 * Las claves están normalizadas (ver `normalizeSportCode`) porque el `code` real del
 * backend se deriva del nombre del deporte y llega con acentos y mayúsculas.
 */
const GLYPH_BY_SPORT_CODE: Record<string, SportGlyphName> = {
  // Slugs en inglés — el vocabulario de los fixtures MSW.
  swimming: 'swimming',
  running: 'running',
  trail: 'trail',
  cycling: 'cycling',
  strength: 'strength',
  triathlon: 'triathlon',
  kayak: 'kayak',
  // El set de Figma rotula este pictograma "piragüismo" (ver cabecera de
  // sport-glyph.tsx): cubre kayak y canoa, que en el catálogo son deportes separados.
  canoe: 'kayak',

  // Codes REALES de beta. El backend deriva el `code` del nombre en español del
  // deporte (`CatalogCode.Slugify`), así que lo que llega es `natacion`, no
  // `swimming`. Esta mitad del mapa es la que faltaba: sin ella no casaba ni un
  // deporte del catálogo real y todos caían al fallback.
  natacion: 'swimming',
  carrera: 'running',
  ciclismo: 'cycling',
  fuerza: 'strength',
  triatlon: 'triathlon',
  canoa: 'kayak',
  piraguismo: 'kayak',
  // Deportes del catálogo real SIN pictograma propio en el set de Figma (acuatlón,
  // duatlón, senderismo…) NO se listan a propósito: se pintan neutros. Añadir aquí
  // un glyph aproximado sería volver a disfrazar un deporte de otro.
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

/** `true` si el color efectivo es el neutro (el deporte se pinta sin identidad propia). */
export function isNeutralSportColor(color: string): boolean {
  return color === NEUTRAL_SPORT_COLOR;
}
