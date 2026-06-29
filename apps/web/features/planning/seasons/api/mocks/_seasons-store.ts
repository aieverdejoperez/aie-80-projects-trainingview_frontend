// Store en memoria del mock de temporadas (board de coach).
//
// En staging (beta) el store se precarga con el fixture planning-list.json para que
// la lista sea navegable sin necesidad de crear temporadas manualmente. Las temporadas
// creadas con POST season/create se añaden ENCIMA del fixture (addSeason sigue igual).
// En producción real este store desaparece y la persistencia la da la BD (Pedro).
//
// Nota: la doctrina original era "vacío + stateful" (arrancar vacío para mostrar el
// empty-state del Figma 17152:26256). Se mantiene el flujo de creación intacto; el
// preload añade datos demo que el backend real sustituirá.

import planningListFx from './fixtures/planning-list.json';

type StoredSeason = Record<string, unknown> & { id: string };

const createdSeasons: StoredSeason[] = planningListFx.plannings as StoredSeason[];
let seq = 0;

/** Lista de temporadas creadas en esta sesión (vacía al arrancar). */
export function listSeasons(): StoredSeason[] {
  return createdSeasons;
}

/** Busca una temporada creada por id (para el detalle). */
export function findSeason(id: string): StoredSeason | undefined {
  return createdSeasons.find((s) => s.id === id);
}

/**
 * Crea una temporada a partir del body del POST: id determinista por contador,
 * macrocycles vacíos y updated_at fresco. Devuelve el Planning completo (encaja
 * con PlanningSchema; el listado descarta los campos extra vía `.pick`).
 */
export function addSeason(body: Record<string, unknown>): StoredSeason {
  seq += 1;
  const season: StoredSeason = {
    ...body,
    id: `planning_mock_${seq}`,
    macrocycles: [],
    updated_at: new Date().toISOString(),
  };
  createdSeasons.push(season);
  return season;
}
