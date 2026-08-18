// Store en memoria del mock de temporadas + planificaciones (board de coach).
//
// Doctrina Temporada≠Planificación (SEASON_PLANNING_MODEL.md): DOS niveles.
//   1. seasonsStore → array de Seasons (GET season/list). Pre-seed: season-list.json.
//   2. plansStore   → Map<planId, StoredPlan> (árboles de periodización) +
//      plansBySeason → Map<seasonId, planId[]>. Pre-seed: plan-detail.json como
//      planificación MAESTRA de "sample-1" + una versión "Plan B" de contingencia
//      (demo del versionado). El resto de temporadas obtienen su maestra vacía
//      on-demand (ensureActivePlan), como haría el backend al crear la temporada.
//
// Cada mutación CRUD (macro/meso/micro) actualiza el árbol del plan para que el
// GET plan/:planId subsiguiente devuelva el estado actual, igual que un backend
// real. En producción este store desaparece: la persistencia la da la BD (Pedro).

import planDetailFx from './fixtures/plan-detail.json';
import seasonListFx from './fixtures/season-list.json';

// ── Tipos internos del store ─────────────────────────────────────────────────

interface StoredMicro {
  id: string;
  days: unknown[];
  [k: string]: unknown;
}
interface StoredMeso {
  id: string;
  microcycles: StoredMicro[];
  [k: string]: unknown;
}
interface StoredMacro {
  id: string;
  mesocycles: StoredMeso[];
  [k: string]: unknown;
}
interface StoredPlan {
  id: string;
  season_id: string;
  is_active: boolean;
  macrocycles: StoredMacro[];
  [k: string]: unknown;
}
type StoredSeason = Record<string, unknown> & {
  id: string;
  active_planning_id?: string;
};

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

// ── SEASONS ──────────────────────────────────────────────────────────────────

const seasonsStore: StoredSeason[] = deepClone(seasonListFx.seasons) as StoredSeason[];
const seasonVisibilityStore = new Map<string, boolean>();
const planVisibilityStore = new Map<string, boolean>();
let seasonSeq = 0;

export function listSeasons(): StoredSeason[] {
  return seasonsStore;
}

export function findSeason(id: string): StoredSeason | undefined {
  return seasonsStore.find((s) => s.id === id);
}
export function getSeasonVisibility(id: string): boolean | undefined {
  return seasonVisibilityStore.get(id) ?? false;
}

export function setSeasonVisibility(id: string, isPublic: boolean): boolean | undefined {
  seasonVisibilityStore.set(id, isPublic);
  return isPublic;
}

export function getPlanVisibility(id: string): boolean | null | undefined {
  const plan = getPlan(id);
  if (!plan || !findSeason(plan.season_id)) return undefined;
  return planVisibilityStore.get(id) ?? null;
}

export function setPlanVisibility(
  id: string,
  isPublic: boolean | null,
): boolean | null | undefined {
  const plan = getPlan(id);
  if (!plan || !findSeason(plan.season_id)) return undefined;
  if (isPublic === null) planVisibilityStore.delete(id);
  else planVisibilityStore.set(id, isPublic);
  return isPublic;
}

/** Alta de temporada: crea el Season Y su planificación maestra vacía (como el backend). */
export function addSeason(body: Record<string, unknown>): StoredSeason {
  seasonSeq += 1;
  const id = `season_mock_${seasonSeq}`;
  const planId = `plan_${id}`;
  const season: StoredSeason = {
    status: 'borrador',
    objectives: [],
    ...body,
    id,
    active_planning_id: planId,
    updated_at: new Date().toISOString(),
  };
  seasonsStore.push(season);
  registerPlan({
    id: planId,
    season_id: id,
    is_active: true,
    name: String(body.name ?? 'Planificación maestra'),
    start_date: body.start_date,
    end_date: body.end_date,
    macrocycles: [],
    discipline_summary: [],
  } as StoredPlan);
  return season;
}

export function deleteSeason(id: string): void {
  const idx = seasonsStore.findIndex((s) => s.id === id);
  if (idx >= 0) seasonsStore.splice(idx, 1);
  for (const planId of plansBySeason.get(id) ?? []) plansStore.delete(planId);
  plansBySeason.delete(id);
}

/** Duplica la temporada y clona sus planificaciones (nuevo id + " (copia)"). */
export function duplicateSeason(id: string): StoredSeason | undefined {
  const season = findSeason(id);
  if (!season) return undefined;
  seasonSeq += 1;
  const newId = `season_dup_${seasonSeq}`;
  const copy: StoredSeason = {
    ...deepClone(season),
    id: newId,
    name: `${String(season.name)} (copia)`,
    status: 'borrador',
    updated_at: new Date().toISOString(),
  };
  for (const planId of plansBySeason.get(id) ?? []) {
    const plan = plansStore.get(planId);
    if (!plan) continue;
    const planCopy = {
      ...deepClone(plan),
      id: `${planId}_dup_${seasonSeq}`,
      season_id: newId,
    };
    registerPlan(planCopy);
    if (plan.is_active) copy.active_planning_id = planCopy.id;
  }
  seasonsStore.push(copy);
  return copy;
}

export function setSeasonStatus(id: string, status: string): StoredSeason | undefined {
  const season = findSeason(id);
  if (!season) return undefined;
  season.status = status;
  season.updated_at = new Date().toISOString();
  return season;
}

// ── PLANS (versiones de planificación) ───────────────────────────────────────

const plansStore = new Map<string, StoredPlan>();
const plansBySeason = new Map<string, string[]>();
let planSeq = 0;

// Marca de los planes DERIVADOS de un atleta (mock; ver `athleteActivePlan` más abajo).
// Se declara AQUÍ, junto al store, y no al lado de su función: `registerPlan` la consulta
// y el seed de abajo llama a `registerPlan` durante la carga del módulo — declararla
// después la dejaría en zona muerta y el módulo reventaría al importarse.
const ATHLETE_PLAN_MARK = '--athlete-';

/** ¿Es el id de un plan derivado de un atleta? */
export function isAthletePlanId(planId: string): boolean {
  return planId.includes(ATHLETE_PLAN_MARK);
}

function registerPlan(plan: StoredPlan): void {
  plansStore.set(plan.id, plan);
  // Los planes DERIVADOS de un atleta (ver más abajo) no se indexan por temporada: si lo
  // hicieran, en cuanto el entrenador guardara la planificación de Ana, "Plan de Ana"
  // aparecería en el selector de versiones de su propia temporada.
  if (isAthletePlanId(plan.id)) return;
  const ids = plansBySeason.get(plan.season_id) ?? [];
  if (!ids.includes(plan.id)) ids.push(plan.id);
  plansBySeason.set(plan.season_id, ids);
}

// Seed: maestra de sample-1 desde el fixture + "Plan B" de contingencia (demo
// del versionado: mismo árbol, inactiva).
registerPlan(deepClone(planDetailFx) as unknown as StoredPlan);
registerPlan({
  ...(deepClone(planDetailFx) as unknown as StoredPlan),
  id: 'plan-sample-1b',
  name: 'Plan B — contingencia',
  is_active: false,
});

export function getPlan(planId: string): StoredPlan | undefined {
  return plansStore.get(planId);
}

export function listPlans(seasonId: string): StoredPlan[] {
  ensureActivePlan(seasonId);
  return (plansBySeason.get(seasonId) ?? [])
    .map((id) => plansStore.get(id))
    .filter((p): p is StoredPlan => Boolean(p));
}

/** Resumen de versión (sin árbol) para GET season/:id/plan/list. */
export function planSummary(plan: StoredPlan): Record<string, unknown> {
  const { id, name, season_id, is_active, start_date, end_date, updated_at } = plan;
  return { id, name, season_id, is_active, start_date, end_date, updated_at };
}

/**
 * Planificación ACTIVA de la temporada. Si la temporada aún no tiene ninguna
 * (seed de lista sin árbol), crea la maestra vacía con el marco de la temporada
 * — igual que el backend, que la auto-crea en el alta.
 */
export function ensureActivePlan(seasonId: string): StoredPlan {
  const existing = (plansBySeason.get(seasonId) ?? [])
    .map((id) => plansStore.get(id))
    .find((p) => p?.is_active);
  if (existing) return existing;
  const season = findSeason(seasonId);
  const plan: StoredPlan = {
    id: `plan-${seasonId}`,
    season_id: seasonId,
    is_active: true,
    name: String(season?.name ?? 'Planificación maestra'),
    start_date: season?.start_date ?? '2026-01-01',
    end_date: season?.end_date ?? '2026-12-31',
    macrocycles: [],
    discipline_summary: [],
  };
  registerPlan(plan);
  return plan;
}

// ── MOCK · planificación POR ATLETA ──────────────────────────────────────────
// El store está indexado por TEMPORADA y las temporadas sembradas son las del usuario
// autenticado: no hay planes de terceros que servir. Para que cambiar de atleta en el
// carril se VEA —y para que se note enseguida si una query key se olvida del sujeto— se
// deriva un árbol DETERMINISTA a partir del id del atleta: mismo id, mismo árbol,
// siempre. Es mock y solo mock; cuando el backend acepte `athleteId` esto se retira.
//
// El plan derivado se guarda en `plansStore` (así el PATCH del board persiste dentro de
// la sesión de mock) pero NO se indexa por temporada (ver `registerPlan`).

/** Hash estable de un id a entero pequeño (no criptográfico: solo reparto). */
function idHash(id: string): number {
  let acc = 0;
  for (let i = 0; i < id.length; i++) acc = (acc * 31 + id.charCodeAt(i)) % 100000;
  return acc;
}

/** Planificación activa DERIVADA de un atleta sobre la maestra de la temporada. */
export function athleteActivePlan(seasonId: string, athleteId: string): StoredPlan {
  const base = ensureActivePlan(seasonId);
  const derivedId = `${base.id}${ATHLETE_PLAN_MARK}${athleteId}`;
  const stored = plansStore.get(derivedId);
  if (stored) return stored;

  const hash = idHash(athleteId);
  const plan: StoredPlan = {
    ...deepClone(base),
    id: derivedId,
    // El nombre lleva el atleta porque es lo que rotula la cabecera del board: sin él,
    // dos atletas con árboles parecidos serían indistinguibles a simple vista.
    name: `${String(base.name ?? 'Planificación')} · ${athleteId}`,
    is_active: true,
    macrocycles: deepClone(base.macrocycles).filter((_, index) => (index + hash) % 3 !== 0),
    updated_at: new Date().toISOString(),
  };
  registerPlan(plan);
  return plan;
}

/** Nueva versión de planificación (POST season/:id/plan/create). */
export function addPlan(seasonId: string, body: Record<string, unknown>): StoredPlan {
  planSeq += 1;
  const season = findSeason(seasonId);
  const source = body.copy_from_plan_id ? plansStore.get(String(body.copy_from_plan_id)) : null;
  const plan: StoredPlan = {
    ...(source ? deepClone(source) : {}),
    id: `plan_mock_${planSeq}`,
    season_id: seasonId,
    is_active: false,
    name: String(body.name ?? 'Nueva planificación'),
    start_date: body.start_date ?? source?.start_date ?? season?.start_date ?? '2026-01-01',
    end_date: body.end_date ?? source?.end_date ?? season?.end_date ?? '2026-12-31',
    macrocycles: source ? deepClone(source.macrocycles) : [],
    discipline_summary: source ? deepClone(source.discipline_summary ?? []) : [],
    updated_at: new Date().toISOString(),
  };
  registerPlan(plan);
  return plan;
}

/** Activa una versión y desactiva las demás de su temporada. */
export function activatePlan(planId: string): StoredPlan | undefined {
  const plan = plansStore.get(planId);
  if (!plan) return undefined;
  for (const id of plansBySeason.get(plan.season_id) ?? []) {
    const sibling = plansStore.get(id);
    if (sibling) sibling.is_active = sibling.id === planId;
  }
  const season = findSeason(plan.season_id);
  if (season) season.active_planning_id = planId;
  return plan;
}

/** PATCH plan/:planId — sustituye el árbol editado (echo con id/updated_at). */
export function updatePlanTree(planId: string, body: Record<string, unknown>): StoredPlan {
  const prev = plansStore.get(planId);
  const updated: StoredPlan = {
    ...(prev ?? { season_id: 'unknown', is_active: true }),
    ...body,
    id: planId,
    macrocycles: (body.macrocycles ?? prev?.macrocycles ?? []) as StoredMacro[],
    updated_at: new Date().toISOString(),
  } as StoredPlan;
  registerPlan(updated);
  return updated;
}

// ── MACROCYCLE mutations (sobre el árbol de un PLAN) ─────────────────────────

let macroSeq = 0;

export function addMacro(planId: string, body: Record<string, unknown>): StoredMacro {
  const plan = ensurePlan(planId);
  macroSeq += 1;
  const macro: StoredMacro = {
    mesocycles: [],
    objectives: [],
    ...body,
    id: `macro_mock_${macroSeq}`,
  };
  plan.macrocycles.push(macro);
  return macro;
}

export function updateMacro(
  planId: string,
  macroId: string,
  body: Record<string, unknown>,
): StoredMacro | undefined {
  const plan = getPlan(planId);
  if (!plan) return undefined;
  const idx = plan.macrocycles.findIndex((m) => m.id === macroId);
  if (idx < 0) return undefined;
  const prev = plan.macrocycles[idx]!;
  const updated: StoredMacro = {
    ...prev,
    ...body,
    id: macroId,
    mesocycles: prev.mesocycles,
  };
  plan.macrocycles[idx] = updated;
  return updated;
}

export function deleteMacro(planId: string, macroId: string): void {
  const plan = getPlan(planId);
  if (!plan) return;
  plan.macrocycles = plan.macrocycles.filter((m) => m.id !== macroId);
}

// ── MESOCYCLE mutations ──────────────────────────────────────────────────────

let mesoSeq = 0;

export function addMeso(
  planId: string,
  macroId: string,
  body: Record<string, unknown>,
): StoredMeso | undefined {
  const plan = ensurePlan(planId);
  const macro = plan.macrocycles.find((m) => m.id === macroId);
  if (!macro) return undefined;
  mesoSeq += 1;
  const meso: StoredMeso = {
    microcycles: [],
    objectives: [],
    ...body,
    id: `meso_mock_${mesoSeq}`,
  };
  macro.mesocycles.push(meso);
  return meso;
}

export function updateMeso(
  planId: string,
  macroId: string,
  mesoId: string,
  body: Record<string, unknown>,
): StoredMeso | undefined {
  const plan = getPlan(planId);
  if (!plan) return undefined;
  const macro = plan.macrocycles.find((m) => m.id === macroId);
  if (!macro) return undefined;
  const idx = macro.mesocycles.findIndex((m) => m.id === mesoId);
  if (idx < 0) return undefined;
  const prev = macro.mesocycles[idx]!;
  const updated: StoredMeso = {
    ...prev,
    ...body,
    id: mesoId,
    microcycles: prev.microcycles,
  };
  macro.mesocycles[idx] = updated;
  return updated;
}

export function deleteMeso(planId: string, macroId: string, mesoId: string): void {
  const plan = getPlan(planId);
  if (!plan) return;
  const macro = plan.macrocycles.find((m) => m.id === macroId);
  if (!macro) return;
  macro.mesocycles = macro.mesocycles.filter((m) => m.id !== mesoId);
}

// ── MICROCYCLE mutations ─────────────────────────────────────────────────────

let microSeq = 0;

export function addMicro(
  planId: string,
  macroId: string,
  mesoId: string,
  body: Record<string, unknown>,
): StoredMicro | undefined {
  const plan = ensurePlan(planId);
  const macro = plan.macrocycles.find((m) => m.id === macroId);
  if (!macro) return undefined;
  const meso = macro.mesocycles.find((m) => m.id === mesoId);
  if (!meso) return undefined;
  microSeq += 1;
  const micro: StoredMicro = {
    days: [],
    notes: '',
    ...body,
    id: `micro_mock_${microSeq}`,
  };
  meso.microcycles.push(micro);
  return micro;
}

export function updateMicro(
  planId: string,
  macroId: string,
  mesoId: string,
  microId: string,
  body: Record<string, unknown>,
): StoredMicro | undefined {
  const plan = getPlan(planId);
  if (!plan) return undefined;
  const macro = plan.macrocycles.find((m) => m.id === macroId);
  if (!macro) return undefined;
  const meso = macro.mesocycles.find((m) => m.id === mesoId);
  if (!meso) return undefined;
  const idx = meso.microcycles.findIndex((m) => m.id === microId);
  if (idx < 0) return undefined;
  const updated: StoredMicro = {
    ...meso.microcycles[idx]!,
    ...body,
    id: microId,
  };
  meso.microcycles[idx] = updated;
  return updated;
}

export function deleteMicro(
  planId: string,
  macroId: string,
  mesoId: string,
  microId: string,
): void {
  const plan = getPlan(planId);
  if (!plan) return;
  const macro = plan.macrocycles.find((m) => m.id === macroId);
  if (!macro) return;
  const meso = macro.mesocycles.find((m) => m.id === mesoId);
  if (!meso) return;
  meso.microcycles = meso.microcycles.filter((m) => m.id !== microId);
}

// ── Helpers ──────────────────────────────────────────────────────────────────

// Árbol mínimo para CRUDs contra un planId desconocido (deep-link a un plan que
// el store no seedeó): mismo comportamiento tolerante del store anterior.
function ensurePlan(planId: string): StoredPlan {
  const existing = plansStore.get(planId);
  if (existing) return existing;
  const plan: StoredPlan = {
    id: planId,
    season_id: 'unknown',
    is_active: true,
    macrocycles: [],
  };
  plansStore.set(planId, plan);
  return plan;
}
