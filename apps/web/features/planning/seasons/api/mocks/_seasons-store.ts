// Store en memoria del mock de temporadas (board de coach).
//
// Arquitectura de dos capas:
//   1. listStore  → array de stubs de lista (GET /season). Pre-seeded con planning-list.json.
//   2. detailStore → Map<id, PlanningDetail completo>. Pre-seeded con planning-detail.json
//      para "sample-1". Se actualiza en cada mutación CRUD (macro/meso/micro) para que
//      el GET /season/:id devuelva el estado actual, igual que haría un backend real.
//
// En producción este store desaparece y la persistencia la da la BD (Pedro).

import planningDetailFx from './fixtures/planning-detail.json';
import planningListFx from './fixtures/planning-list.json';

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
interface StoredDetail {
  id: string;
  macrocycles: StoredMacro[];
  [k: string]: unknown;
}
type StoredSeason = Record<string, unknown> & { id: string };

// ── LIST STORE ───────────────────────────────────────────────────────────────

const listStore: StoredSeason[] = planningListFx.plannings as StoredSeason[];
let listSeq = 0;

export function listSeasons(): StoredSeason[] {
  return listStore;
}

export function findSeason(id: string): StoredSeason | undefined {
  return listStore.find((s) => s.id === id);
}

export function addSeason(body: Record<string, unknown>): StoredSeason {
  listSeq += 1;
  const id = `planning_mock_${listSeq}`;
  const season: StoredSeason = {
    ...body,
    id,
    macrocycles: [],
    updated_at: new Date().toISOString(),
  };
  listStore.push(season);
  // Seed the detail store so GET /season/:id works immediately after creation
  detailStore.set(id, { ...season, macrocycles: [] } as StoredDetail);
  return season;
}

// ── DETAIL STORE ─────────────────────────────────────────────────────────────
// Pre-seeded with a deep clone of the fixture so mutations don't corrupt the import.

const detailStore = new Map<string, StoredDetail>();
detailStore.set(
  'sample-1',
  JSON.parse(JSON.stringify(planningDetailFx)) as unknown as StoredDetail,
);

export function getDetail(id: string): StoredDetail | undefined {
  return detailStore.get(id);
}

// ── MACROCYCLE mutations ─────────────────────────────────────────────────────

let macroSeq = 0;

export function addMacro(seasonId: string, body: Record<string, unknown>): StoredMacro {
  const detail = ensureDetail(seasonId);
  macroSeq += 1;
  const macro: StoredMacro = {
    type: 'annual',
    mesocycles: [],
    objectives: '',
    ...body,
    id: `macro_mock_${macroSeq}`,
  };
  detail.macrocycles.push(macro);
  return macro;
}

export function updateMacro(
  seasonId: string,
  macroId: string,
  body: Record<string, unknown>,
): StoredMacro | undefined {
  const detail = getDetail(seasonId);
  if (!detail) return undefined;
  const idx = detail.macrocycles.findIndex((m) => m.id === macroId);
  if (idx < 0) return undefined;
  const prev = detail.macrocycles[idx]!;
  const updated: StoredMacro = {
    ...prev,
    ...body,
    id: macroId,
    mesocycles: prev.mesocycles,
  };
  detail.macrocycles[idx] = updated;
  return updated;
}

export function deleteMacro(seasonId: string, macroId: string): void {
  const detail = getDetail(seasonId);
  if (!detail) return;
  detail.macrocycles = detail.macrocycles.filter((m) => m.id !== macroId);
}

// ── MESOCYCLE mutations ──────────────────────────────────────────────────────

let mesoSeq = 0;

export function addMeso(
  seasonId: string,
  macroId: string,
  body: Record<string, unknown>,
): StoredMeso | undefined {
  const detail = ensureDetail(seasonId);
  const macro = detail.macrocycles.find((m) => m.id === macroId);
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
  seasonId: string,
  macroId: string,
  mesoId: string,
  body: Record<string, unknown>,
): StoredMeso | undefined {
  const detail = getDetail(seasonId);
  if (!detail) return undefined;
  const macro = detail.macrocycles.find((m) => m.id === macroId);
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

export function deleteMeso(seasonId: string, macroId: string, mesoId: string): void {
  const detail = getDetail(seasonId);
  if (!detail) return;
  const macro = detail.macrocycles.find((m) => m.id === macroId);
  if (!macro) return;
  macro.mesocycles = macro.mesocycles.filter((m) => m.id !== mesoId);
}

// ── MICROCYCLE mutations ─────────────────────────────────────────────────────

let microSeq = 0;

export function addMicro(
  seasonId: string,
  macroId: string,
  mesoId: string,
  body: Record<string, unknown>,
): StoredMicro | undefined {
  const detail = ensureDetail(seasonId);
  const macro = detail.macrocycles.find((m) => m.id === macroId);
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
  seasonId: string,
  macroId: string,
  mesoId: string,
  microId: string,
  body: Record<string, unknown>,
): StoredMicro | undefined {
  const detail = getDetail(seasonId);
  if (!detail) return undefined;
  const macro = detail.macrocycles.find((m) => m.id === macroId);
  if (!macro) return undefined;
  const meso = macro.mesocycles.find((m) => m.id === mesoId);
  if (!meso) return undefined;
  const idx = meso.microcycles.findIndex((m) => m.id === microId);
  if (idx < 0) return undefined;
  const updated: StoredMicro = { ...meso.microcycles[idx]!, ...body, id: microId };
  meso.microcycles[idx] = updated;
  return updated;
}

export function deleteMicro(
  seasonId: string,
  macroId: string,
  mesoId: string,
  microId: string,
): void {
  const detail = getDetail(seasonId);
  if (!detail) return;
  const macro = detail.macrocycles.find((m) => m.id === macroId);
  if (!macro) return;
  const meso = macro.mesocycles.find((m) => m.id === mesoId);
  if (!meso) return;
  meso.microcycles = meso.microcycles.filter((m) => m.id !== microId);
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function ensureDetail(seasonId: string): StoredDetail {
  const existing = detailStore.get(seasonId);
  if (existing) return existing;
  const detail: StoredDetail = { id: seasonId, macrocycles: [] };
  detailStore.set(seasonId, detail);
  return detail;
}
