// Alta de sesión desde la UI: valores por defecto del cuerpo de POST training-sessions.
//
// El backend exige date, time, seasonId y sportId (R11): una sesión no puede nacer
// "en blanco". Estos son los valores con los que se abre el editor; todos son
// editables después y viajan en el PATCH.

import type { CreateSessionRequest } from '../api/contracts/sessions.contract';

/** Hora por defecto de una sesión nueva (HH:mm). */
export const NEW_SESSION_DEFAULT_TIME = '18:00';

/**
 * Deporte por defecto. Vocabulario cerrado del editor (ActivityType), texto opaco
 * para el backend: no es un uuid ni se valida contra sports_catalog.
 */
export const NEW_SESSION_DEFAULT_SPORT_ID = 'swimming';

/** Fecha local de hoy en YYYY-MM-DD (no UTC: la sesión se programa en local). */
export function todayIso(now: Date = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

/**
 * Cuerpo del alta. `seasonId` es el IDENTIFICADOR de temporada ya resuelto desde el
 * slug de la URL — el slug es híbrido (`slugify(nombre)-sufijo`) y el backend no lo
 * entiende: filtraría por un valor que no casa con ninguna fila.
 */
export function buildNewSessionRequest(
  seasonId: string,
  specificSportId?: string,
  now?: Date,
): CreateSessionRequest {
  return {
    date: todayIso(now),
    time: NEW_SESSION_DEFAULT_TIME,
    seasonId,
    sportId: NEW_SESSION_DEFAULT_SPORT_ID,
    specificSportId,
  };
}
