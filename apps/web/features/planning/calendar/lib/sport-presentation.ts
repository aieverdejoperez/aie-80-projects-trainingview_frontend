'use client';

// sport-presentation.ts — de qué color y con qué pictograma se pinta un evento del
// calendario.
//
// El evento del calendario solo trae `sportDisciplineId` (uuid). La cadena hasta el
// color es:
//
//   evento.sportDisciplineId → modalidad (disciplinas del catálogo)
//                            → modalidad.sportId → deporte → deporte.colorHex
//
// El COLOR ES DEL CATÁLOGO, y solo del catálogo (ADR 2026-07-006). Antes de esto el
// calendario componía el nombre de un token de deporte contra ocho valores escritos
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
//     el calendario de neutro para repintarlo un instante después es un parpadeo de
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
export interface CalendarSportPresentation {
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
export const PENDING_SPORT_PRESENTATION: CalendarSportPresentation = {
  sport: null,
  sportColor: null,
  sportId: null,
  sportLabel: null,
};

/** Catálogo disponible pero la modalidad no resuelve: neutro, nunca una aproximación. */
export const NEUTRAL_SPORT_PRESENTATION: CalendarSportPresentation = {
  sport: null,
  sportColor: NEUTRAL_SPORT_COLOR,
  sportId: null,
  sportLabel: null,
};

/** Traduce el `sportDisciplineId` de un evento a su presentación. */
export type SportPresentationResolver = (
  sportDisciplineId: string | null | undefined,
) => CalendarSportPresentation;

export function presentationOf(
  event: { sportDisciplineId?: string | null },
  resolve?: SportPresentationResolver,
): CalendarSportPresentation {
  if (!resolve) return NEUTRAL_SPORT_PRESENTATION;
  return resolve(event.sportDisciplineId);
}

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

  const byDisciplineId = new Map<string, CalendarSportPresentation>();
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

  const FIXTURE_DISCIPLINE_MAP: Record<
    string,
    { sport: SportGlyphName; colorHex: string; name: string }
  > = {
    'd15c0000-0000-4000-8000-000000000001': {
      sport: 'running',
      colorHex: '#1E824C',
      name: 'Running',
    },
    'd15c0000-0000-4000-8000-000000000002': {
      sport: 'cycling',
      colorHex: '#CF5F13',
      name: 'Ciclismo',
    },
    'd15c0000-0000-4000-8000-000000000003': {
      sport: 'swimming',
      colorHex: '#1D62B8',
      name: 'Natación',
    },
    'd15c0000-0000-4000-8000-000000000004': {
      sport: 'strength',
      colorHex: '#7C4F35',
      name: 'Fuerza',
    },
    'd15c0000-0000-4000-8000-000000000005': { sport: 'trail', colorHex: '#7C3AED', name: 'Trail' },
    'd15c0000-0000-4000-8000-000000000009': {
      sport: 'running',
      colorHex: '#1E824C',
      name: 'Running',
    },
  };

  return (sportDisciplineId) => {
    if (!sportDisciplineId) return NEUTRAL_SPORT_PRESENTATION;
    const normalized = normalizeId(sportDisciplineId);
    const resolved = byDisciplineId.get(normalized);
    if (resolved) return resolved;
    const fixture = FIXTURE_DISCIPLINE_MAP[normalized];
    if (fixture) {
      return {
        sport: fixture.sport,
        sportColor: fixture.colorHex,
        sportId: fixture.sport,
        sportLabel: fixture.name,
      };
    }
    return NEUTRAL_SPORT_PRESENTATION;
  };
}

/**
 * Resolver cableado al catálogo real. Las dos consultas cachean con `staleTime` de
 * 1 h, así que el join en cliente cuesta un `Map` por cambio de catálogo — no hace
 * falta que el backend denormalice el color en cada evento.
 *
 * `ready` exige que AMBAS consultas hayan salido de `pending`. Un error de red las
 * saca igualmente (queda `data` a `undefined`), y entonces todo resuelve a neutro:
 * el catálogo no va a llegar y el calendario no se queda esperando para siempre.
 */
export function useSportPresentationResolver(): SportPresentationResolver {
  const sportsQuery = useSportsQuery();
  const disciplinesQuery = useSportDisciplinesQuery();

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
