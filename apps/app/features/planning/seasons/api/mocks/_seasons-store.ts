// Store en memoria del mock de temporadas (board de coach).
//
// Doctrina "vacío + stateful" (decisión Carles 2026-06-19): el listado arranca
// VACÍO para que un coach sin temporadas vea el ESTADO VACÍO (Figma 17152:26256
// — "Aún no hay temporadas"). Al crear una temporada (POST season/create) se
// añade aquí y pasa a verse en el board (GET season/list) y en el detalle
// (GET season/:id). Flujo real: cuenta nueva → vacío → crea la primera → aparece.
//
// In-memory por sesión de página: se resetea en cada recarga, de modo que cada
// arranque vuelve a mostrar el vacío por defecto (que es justo el estado inicial
// que pide el diseño). Cuando el backend (Pedro) implemente season/* real, este
// store desaparece y la persistencia la da la BD.

type StoredSeason = Record<string, unknown> & { id: string };

const createdSeasons: StoredSeason[] = [];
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
