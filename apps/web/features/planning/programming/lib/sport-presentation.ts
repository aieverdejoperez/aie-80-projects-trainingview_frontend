'use client';

// sport-presentation.ts — de qué color y con qué pictograma se pinta un evento del
// programmingio.
//
// El evento del programmingio solo trae `sportDisciplineId` (uuid). La cadena hasta el
// color es:
//
//   evento.sportDisciplineId → modalidad (disciplinas del catálogo)
//                            → modalidad.sportId → deporte → deporte.colorHex
//
// El COLOR ES DEL CATÁLOGO, y solo del catálogo (ADR 2026-07-006). Antes de esto el
// programmingio componía el nombre de un token de deporte contra ocho valores escritos
// a mano en theme.css: no reconocía casi ninguna modalidad real
// (acuatlón, gravel, hiit, mtb, spinning, trx…) y las que sí reconocía las pintaba de
// un color que contradecía al de la base de datos (running verde aquí, naranja en el
// catálogo).
//
// REGLAS (las mismas de `shared/sports-catalog/sport-presentation.ts`, que es donde
// viven las primitivas — aquí solo se hace el JOIN):
//
//   · Deporte sin `colorHex`, o modalidad que no resuelve → NEUTRO. Jamás el color
//     de otro deporte: una actividad disfrazada es una mentira que el usuario no
//     puede detectar.
//   · El pictograma sale del `code` del DEPORTE PADRE vía `sportGlyphForCode()`, y
//     `null` es una respuesta legítima (se pinta la caja sin trazo).
//   · Mientras el catálogo está en vuelo el color es `null` — NO neutro. Pintar todo
//     el programmingio de neutro para repintarlo un instante después es un parpadeo de
//     color en toda la pantalla; se mantiene el estilo sin color hasta saber.

import {
  NEUTRAL_SPORT_COLOR,
  type Sport,
  type SportDiscipline,
  sportColor,
  sportGlyphForCode,
  useSportDisciplinesQuery,
  useSportsQuery,
} from '@/shared/sports-catalog';
import type { SportGlyphName } from '@/shared/ui';
import { useMemo } from 'react';

/** Cómo se pinta un evento: pictograma del deporte padre + color del catálogo. */
export interface ProgrammingSportPresentation {
  /** Glyph del set oficial, o `null` si el FE no tiene pictograma para ese deporte. */
  sport: SportGlyphName | null;
  /** Color del catálogo, el neutro, o `null` mientras el catálogo no ha llegado. */
  sportColor: string | null;
  /** Identidad del deporte padre para agregados; null si la modalidad no resuelve. */
  sportId?: string | null;
  /** Nombre del catálogo que se muestra en agregados; null si no hay relación válida. */
  sportLabel?: string | null;
}

/** Catálogo todavía en vuelo: no se sabe el color, así que no se pinta ninguno. */
export const PENDING_SPORT_PRESENTATION: ProgrammingSportPresentation = {
  sport: null,
  sportColor: null,
  sportId: null,
  sportLabel: null,
};

/** Catálogo disponible pero la modalidad no resuelve: neutro, nunca una aproximación. */
export const NEUTRAL_SPORT_PRESENTATION: ProgrammingSportPresentation = {
  sport: null,
  sportColor: NEUTRAL_SPORT_COLOR,
  sportId: null,
  sportLabel: null,
};

/** Traduce el `sportDisciplineId` de un evento a su presentación. */
export type SportPresentationResolver = (
  sportDisciplineId: string | null | undefined,
) => ProgrammingSportPresentation;

/**
 * Los GUID del catálogo de beta se cargaron por CSV y su serialización no está
 * garantizada en un único caso: la comparación se hace normalizada, no con `===`
 * sobre la cadena cruda.
 */
function normalizeId(id: string): string {
  return id.trim().toLowerCase();
}

/**
 * Índice `disciplineId → presentación`, construido una vez por render del catálogo.
 * Con `ready === false` (catálogo en vuelo) devuelve siempre el pendiente: es la
 * única forma de no pintar un color que luego cambia.
 */
export function buildSportPresentationResolver(options: {
  sports: readonly Sport[];
  disciplines: readonly SportDiscipline[];
  ready: boolean;
}): SportPresentationResolver {
  if (!options.ready) return () => PENDING_SPORT_PRESENTATION;

  const sportById = new Map<string, Sport>();
  for (const sport of options.sports) sportById.set(normalizeId(sport.id), sport);

  const byDisciplineId = new Map<string, ProgrammingSportPresentation>();
  for (const discipline of options.disciplines) {
    const parent = sportById.get(normalizeId(discipline.sportId));
    // Modalidad huérfana (su deporte no está en el catálogo): no hay color legítimo
    // que darle, así que ni siquiera se indexa y cae al neutro como cualquier otra.
    if (!parent) continue;
    byDisciplineId.set(normalizeId(discipline.id), {
      sport: sportGlyphForCode(parent.code) ?? null,
      sportColor: sportColor(parent),
      sportId: parent.id,
      sportLabel: parent.name,
    });
  }

  return (sportDisciplineId) => {
    if (!sportDisciplineId) return NEUTRAL_SPORT_PRESENTATION;
    return byDisciplineId.get(normalizeId(sportDisciplineId)) ?? NEUTRAL_SPORT_PRESENTATION;
  };
}

/**
 * Resolver cableado al catálogo real. Las dos consultas cachean con `staleTime` de
 * 1 h, así que el join en cliente cuesta un `Map` por cambio de catálogo — no hace
 * falta que el backend denormalice el color en cada evento.
 *
 * `ready` exige que AMBAS consultas hayan salido de `pending`. Un error de red las
 * saca igualmente (queda `data` a `undefined`), y entonces todo resuelve a neutro:
 * el catálogo no va a llegar y el programmingio no se queda esperando para siempre.
 */
export function useSportPresentationResolver(): SportPresentationResolver {
  // `historical`: este resolver no ofrece nada, INTERPRETA lo ya guardado. Una actividad
  // de hace tres semanas cuya modalidad se dio de baja después sigue siendo de ese deporte
  // y conserva su pictograma y su color; con el catálogo vigente se quedaba sin ninguno de
  // los dos, porque el índice de abajo solo conoce lo que recibe.
  const sportsQuery = useSportsQuery({ scope: 'historical' });
  const disciplinesQuery = useSportDisciplinesQuery({ scope: 'historical' });

  const sports = sportsQuery.data;
  const disciplines = disciplinesQuery.data;
  const ready = !sportsQuery.isPending && !disciplinesQuery.isPending;

  return useMemo(
    () =>
      buildSportPresentationResolver({
        sports: sports ?? [],
        disciplines: disciplines ?? [],
        ready,
      }),
    [sports, disciplines, ready],
  );
}
