'use client';

import { addDays, differenceInDays, format, parseISO } from 'date-fns';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { safeMigrate } from '@/shared/persist/safe-persist';
import type {
  Day,
  MacrocycleCreator as Macrocycle,
  MesocycleCreator as Mesocycle,
  MicrocycleCreator as Microcycle,
  PlanningCreator as Planning,
  Session,
} from './api/contracts/planning-creator.contract';
// Type-only: la identidad de temporada vive en season-store (F2). Import de tipo
// (se borra al compilar) → no crea ciclo en runtime con season-store, que sí
// importa este store para arrastrar el árbol al cambiar de temporada.
import type { SeasonRef } from './season-store';
import { getNextMacroDates, getNextMesoDates, getNextMicroDates } from './utils/cycle-dates';

const STORAGE_KEY = 'tv:planning-creator:v1';
// Sube SOLO cuando cambie el shape/semántica de lo persistido (no por deploy).
// Cada salto añade su paso en `migrations` del safeMigrate del persist.
const STORE_VERSION = 3;

const isoDate = (d: Date) => format(d, 'yyyy-MM-dd');

const newId = (_prefix?: string) => crypto.randomUUID();

// F2 (doctrina Temporada≠Planificación): este store ya NO es dueño de la lista
// de temporadas (`availablePlannings` se retiró) — esa identidad vive en
// `season-store.ts`, alimentada por el servidor. Aquí queda SOLO el árbol de
// periodización editable del creator, indexado por id de TEMPORADA.
export interface PlanningCreatorState {
  active: Planning;
  /**
   * Árboles de las temporadas NO activas, por id (persistidos). Solo el árbol de
   * la activa vive en `active`; al cambiar con setActivePlanning el saliente se
   * guarda aquí y el entrante se recupera de aquí (o se crea seed si no existía).
   */
  planningsById: Record<string, Planning>;
  /**
   * Cambia el árbol activo al de la temporada indicada, preservando el saliente.
   * Recibe la referencia completa (no solo el id) porque la lista de temporadas
   * ya no vive aquí: si nunca se abrió, se siembra con su identidad.
   */
  setActivePlanning: (season: SeasonRef) => void;
  /**
   * Sustituye el árbol local por la representación confirmada por el servidor.
   * `preserveHistory` mantiene los stacks de undo/redo: se usa tras GUARDAR
   * (el guardado no debe borrar el historial del usuario); la hidratación
   * inicial/refetch externo lo deja a false y resetea.
   */
  hydratePlanning: (planning: Planning, opts?: { preserveHistory?: boolean }) => void;

  // ─── Historial (Undo/Redo) ──────────────────────────────────────────────────
  past: Planning[];
  future: Planning[];
  isDirty: boolean;
  undo: () => void;
  redo: () => void;
  clearHistory: () => void;
  setClean: () => void; // Llama a esto tras guardar en el servidor

  selectedMacroId: string | null;
  selectedMesoId: string | null;
  selectedMicroId: string | null;
  selectMacro: (macroId: string | null) => void;
  selectMeso: (macroId: string, mesoId: string | null) => void;
  selectMicro: (macroId: string, mesoId: string, microId: string | null) => void;

  setName: (name: string) => void;
  renamePlanning: (planningId: string, name: string) => void;
  setRange: (startISO: string, endISO: string) => void;

  addMacrocycle: (macrocycle?: Macrocycle) => void;
  updateMacrocycle: (id: string, patch: Partial<Macrocycle>) => void;
  removeMacrocycle: (id: string) => void;

  addMesocycle: (macroId: string, mesocycle?: Mesocycle) => void;
  updateMesocycle: (macroId: string, mesoId: string, patch: Partial<Mesocycle>) => void;
  removeMesocycle: (macroId: string, mesoId: string) => void;

  addMicrocycle: (macroId: string, mesoId: string, microcycle?: Microcycle) => void;
  updateMicrocycle: (
    macroId: string,
    mesoId: string,
    microId: string,
    patch: Partial<Microcycle>,
  ) => void;
  removeMicrocycle: (macroId: string, mesoId: string, microId: string) => void;

  addDay: (macroId: string, mesoId: string, microId: string) => void;
  removeDay: (macroId: string, mesoId: string, microId: string, dayId: string) => void;
  updateDay: (
    macroId: string,
    mesoId: string,
    microId: string,
    dayId: string,
    patch: Partial<Day>,
  ) => void;

  addSession: (
    macroId: string,
    mesoId: string,
    microId: string,
    dayId: string,
    session?: Session,
  ) => void;
  /**
   * Fija el tiempo total (minutos) de una zona de la hoja Volumen/Tiempo para un
   * micro. Zonas: 1 = sesiones 'low' · 2 = 'moderate' · 3 = 'high'+'maximal'.
   * Escala proporcionalmente las sesiones existentes de la zona (o crea una nueva
   * en el primer día del micro si no hay ninguna).
   */
  setMicroZoneTime: (microId: string, zone: SheetZone, minutes: number) => void;
  updateSession: (
    macroId: string,
    mesoId: string,
    microId: string,
    dayId: string,
    sessionId: string,
    patch: Partial<Session>,
  ) => void;
  removeSession: (
    macroId: string,
    mesoId: string,
    microId: string,
    dayId: string,
    sessionId: string,
  ) => void;

  reset: () => void;
}

// ─── Edición por zonas (hoja Volumen/Tiempo — Figma 17643:17757) ─────────────

export type SheetZone = 1 | 2 | 3;

const ZONE_INTENSITIES: Record<SheetZone, ReadonlyArray<Session['intensity']>> = {
  1: ['low'],
  2: ['moderate'],
  3: ['high', 'maximal'],
};

// Intensidad representativa al crear una sesión nueva desde la hoja.
const ZONE_NEW_SESSION_INTENSITY: Record<SheetZone, Session['intensity']> = {
  1: 'low',
  2: 'moderate',
  3: 'high',
};

// Cap del contrato: SessionSchema.duration_min ≤ 600.
const MAX_SESSION_MIN = 600;

// Trocea un total de minutos en sesiones válidas según el cap del contrato.
function chunkMinutes(total: number): number[] {
  const chunks: number[] = [];
  let rem = total;
  while (rem > 0) {
    const c = Math.min(MAX_SESSION_MIN, rem);
    chunks.push(c);
    rem -= c;
  }
  return chunks;
}

function buildZoneSessions(count: number, dur: number[], zone: SheetZone): Session[] {
  return dur.map((d, i) => ({
    id: newId('sess'),
    name: `Sesión ${count + i + 1}`,
    type: 'endurance',
    duration_min: d,
    intensity: ZONE_NEW_SESSION_INTENSITY[zone],
    description: '',
  }));
}

/**
 * Aplica un total de minutos a la zona de un micro de forma inmutable:
 * - Con sesiones de la zona → escala proporcional (uniforme si la suma actual es 0),
 *   redondeo a int con corrección del drift en la última sesión y cap 600/sesión
 *   (el exceso se reparte en las demás; si todas tocan el cap, sesiones extra).
 * - Sin sesiones y minutes > 0 → crea sesiones en el primer día del micro.
 * - minutes === 0 → pone a 0 las duraciones (no borra sesiones del usuario).
 */
function applyZoneTimeToMicro(micro: Microcycle, zone: SheetZone, rawMinutes: number): Microcycle {
  const minutes = Math.max(0, Math.round(rawMinutes));
  const intensities = ZONE_INTENSITIES[zone];

  const zoneSessions: Session[] = [];
  let lastZoneDayId: string | null = null;
  for (const day of micro.days) {
    for (const session of day.sessions) {
      if (intensities.includes(session.intensity)) {
        zoneSessions.push(session);
        lastZoneDayId = day.id;
      }
    }
  }

  // Sin sesiones de la zona: crear en el primer día (si lo hay; la UI deshabilita si no).
  if (zoneSessions.length === 0) {
    if (minutes === 0 || micro.days.length === 0) return micro;
    const firstDay = micro.days[0]!;
    const created = buildZoneSessions(firstDay.sessions.length, chunkMinutes(minutes), zone);
    return {
      ...micro,
      days: micro.days.map((day) =>
        day.id === firstDay.id ? { ...day, sessions: [...day.sessions, ...created] } : day,
      ),
    };
  }

  // Reparto proporcional con drift de redondeo corregido en la última sesión.
  const n = zoneSessions.length;
  const currentSum = zoneSessions.reduce((acc, s) => acc + s.duration_min, 0);
  const next = zoneSessions.map((s) =>
    Math.round(currentSum > 0 ? (s.duration_min / currentSum) * minutes : minutes / n),
  );
  const drift = minutes - next.reduce((acc, v) => acc + v, 0);
  next[n - 1] = Math.max(0, next[n - 1]! + drift);

  // Cap 600: recorta y redistribuye el exceso entre sesiones con margen.
  let excess = 0;
  for (let i = 0; i < n; i++) {
    if (next[i]! > MAX_SESSION_MIN) {
      excess += next[i]! - MAX_SESSION_MIN;
      next[i] = MAX_SESSION_MIN;
    }
  }
  for (let i = 0; i < n && excess > 0; i++) {
    const add = Math.min(MAX_SESSION_MIN - next[i]!, excess);
    next[i] = next[i]! + add;
    excess -= add;
  }

  const byId = new Map(zoneSessions.map((s, i) => [s.id, next[i]!]));
  // Exceso restante (todas al cap) → sesiones extra en el día de la última sesión de zona.
  const extraDayId = excess > 0 ? lastZoneDayId : null;

  return {
    ...micro,
    days: micro.days.map((day) => {
      const sessions = day.sessions.map((s) =>
        byId.has(s.id) ? { ...s, duration_min: byId.get(s.id)! } : s,
      );
      if (day.id === extraDayId) {
        return {
          ...day,
          sessions: [
            ...sessions,
            ...buildZoneSessions(sessions.length, chunkMinutes(excess), zone),
          ],
        };
      }
      return { ...day, sessions };
    }),
  };
}

function buildDays(startISO: string, endISO: string): Day[] {
  const start = parseISO(startISO);
  const end = parseISO(endISO);
  const days: Day[] = [];
  let cursor = start;
  let i = 0;
  // El contrato funcional incluye tanto el día inicial como el final.
  while (cursor <= end && i < 21) {
    days.push({
      id: newId('day'),
      date: isoDate(cursor),
      name: '',
      notes: '',
      sessions: [],
    });
    cursor = addDays(cursor, 1);
    i += 1;
  }
  return days;
}

function reconcileMicro(micro: Microcycle): Microcycle {
  const expectedDays = buildDays(micro.start_date, micro.end_date);
  const byDate = new Map(micro.days.map((d) => [d.date, d]));
  return {
    ...micro,
    days: expectedDays.map((expected) => byDate.get(expected.date) ?? expected),
  };
}

function shiftMicrocycle(micro: Microcycle, newStart: Date): Microcycle {
  const durationDays = Math.max(
    1,
    differenceInDays(parseISO(micro.end_date), parseISO(micro.start_date)) + 1,
  );
  const newEnd = addDays(newStart, durationDays - 1);
  const microStart = isoDate(newStart);
  const microEnd = isoDate(newEnd);

  return reconcileMicro({
    ...micro,
    start_date: microStart,
    end_date: microEnd,
  });
}

function shiftMesocycle(meso: Mesocycle, newStart: Date): Mesocycle {
  let currentCursor = newStart;
  const shiftedMicros: Microcycle[] = [];

  for (const micro of meso.microcycles) {
    const shifted = shiftMicrocycle(micro, currentCursor);
    shiftedMicros.push(shifted);
    currentCursor = addDays(parseISO(shifted.end_date), 1);
  }

  const mesoStart = isoDate(newStart);
  let mesoEnd: string;

  const durationDays = Math.max(
    1,
    differenceInDays(parseISO(meso.end_date), parseISO(meso.start_date)) + 1,
  );
  const originalEnd = isoDate(addDays(newStart, durationDays - 1));

  if (shiftedMicros.length > 0) {
    // `!` y no `?.`: `shiftedMicros.length > 0` YA lo garantiza no-nulo. El 12-08-2026 un
    // find-replace mecánico de Carles (commit d85ca277, 1.753 ficheros) convirtió esto a
    // `?.` sin comprobar que compilaba: `string | undefined` no encaja en `mesoEnd: string`.
    const lastMicroEnd = shiftedMicros[shiftedMicros.length - 1]!.end_date;
    mesoEnd = lastMicroEnd > originalEnd ? lastMicroEnd : originalEnd;
  } else {
    mesoEnd = originalEnd;
  }

  return {
    ...meso,
    start_date: mesoStart,
    end_date: mesoEnd,
    microcycles: shiftedMicros,
  };
}

function shiftMacrocycle(macro: Macrocycle, newStart: Date): Macrocycle {
  let currentCursor = newStart;
  const shiftedMesos: Mesocycle[] = [];

  for (const meso of macro.mesocycles) {
    const shifted = shiftMesocycle(meso, currentCursor);
    shiftedMesos.push(shifted);
    currentCursor = addDays(parseISO(shifted.end_date), 1);
  }

  const macroStart = isoDate(newStart);
  let macroEnd: string;

  const durationDays = Math.max(
    1,
    differenceInDays(parseISO(macro.end_date), parseISO(macro.start_date)) + 1,
  );
  const originalEnd = isoDate(addDays(newStart, durationDays - 1));

  if (shiftedMesos.length > 0) {
    const lastMesoEnd = shiftedMesos[shiftedMesos.length - 1]!.end_date; // ver nota arriba
    macroEnd = lastMesoEnd > originalEnd ? lastMesoEnd : originalEnd;
  } else {
    macroEnd = originalEnd;
  }

  return {
    ...macro,
    start_date: macroStart,
    end_date: macroEnd,
    mesocycles: shiftedMesos,
  };
}

function cascadePlanningDates(planning: Planning): Planning {
  if (planning.macrocycles.length === 0) return planning;

  // El `return` de arriba ya descarta el vacío: `!` es correcto. Ver nota de la línea ~329.
  let currentCursor = parseISO(planning.macrocycles[0]!.start_date);
  const updatedMacros: Macrocycle[] = [];

  for (const macro of planning.macrocycles) {
    const shifted = shiftMacrocycle(macro, currentCursor);
    updatedMacros.push(shifted);
    currentCursor = addDays(parseISO(shifted.end_date), 1);
  }

  return {
    ...planning,
    macrocycles: updatedMacros,
  };
}

function rebuild(planning: Planning): Planning {
  return cascadePlanningDates(planning);
}

// El árbol inicial se indexa con el id de la temporada activa por defecto (F2:
// antes llevaba un id aleatorio que no existía en la lista → el slug del primer
// render no resolvía y el árbol quedaba huérfano al cambiar de temporada).
const DEFAULT_SEASON_ID = 'sample-1';

function buildInitialPlanning(): Planning {
  const today = new Date();
  const seasonStart = new Date(today.getFullYear(), 0, 1);
  const seasonEnd = new Date(today.getFullYear(), 11, 31);
  return {
    id: DEFAULT_SEASON_ID,
    name: 'Planning anual triatlón 2026',
    start_date: isoDate(seasonStart),
    end_date: isoDate(seasonEnd),
    macrocycles: [],
  };
}

// Seed para una temporada que aún no tiene árbol (mismo factory que el inicial,
// con la identidad que llega de season-store).
function buildSeedPlanning(season: SeasonRef): Planning {
  return {
    ...buildInitialPlanning(),
    id: season.id,
    name: season.name,
    start_date: season.start_date ?? buildInitialPlanning().start_date,
    end_date: season.end_date ?? buildInitialPlanning().end_date,
  };
}

// Helper para empujar al historial
function pushHistory(state: PlanningCreatorState, nextActive: Planning) {
  return {
    past: [...state.past, state.active],
    future: [],
    active: nextActive,
    isDirty: true,
  };
}

export const usePlanningCreatorStore = create<PlanningCreatorState>()(
  persist(
    (set) => ({
      active: buildInitialPlanning(),
      planningsById: {},
      past: [],
      future: [],
      isDirty: false,

      setActivePlanning: (season) =>
        set((s) => {
          if (season.id === s.active.id) return {};
          // Árbol entrante: el guardado bajo su id, o seed si nunca se abrió.
          const { [season.id]: stored, ...rest } = s.planningsById;
          return {
            // La IDENTIDAD (nombre/deporte) la manda siempre la temporada, no el
            // árbol: un árbol local guardado puede tener el nombre stale respecto
            // al servidor (rename en otro dispositivo). El árbol solo aporta ciclos.
            active: rebuild({
              ...(stored ?? buildSeedPlanning(season)),
              name: season.name,
            }),
            // El árbol saliente se preserva bajo su id (el usuario no pierde nada).
            planningsById: { ...rest, [s.active.id]: s.active },
            // La selección macro/meso/micro pertenece al árbol saliente.
            selectedMacroId: null,
            selectedMesoId: null,
            selectedMicroId: null,
            past: [],
            future: [],
            isDirty: false,
          };
        }),

      hydratePlanning: (planning, opts) =>
        set((state) => {
          const active = rebuild(planning);
          const selectedMacro = active.macrocycles.find(
            (macro) => macro.id === state.selectedMacroId,
          );
          const selectedMeso = selectedMacro?.mesocycles.find(
            (meso) => meso.id === state.selectedMesoId,
          );
          const selectedMicro = selectedMeso?.microcycles.find(
            (micro) => micro.id === state.selectedMicroId,
          );
          return {
            active,
            selectedMacroId: selectedMacro?.id ?? null,
            selectedMesoId: selectedMeso?.id ?? null,
            selectedMicroId: selectedMicro?.id ?? null,
            past: opts?.preserveHistory ? state.past : [],
            future: opts?.preserveHistory ? state.future : [],
            isDirty: false,
          };
        }),

      undo: () =>
        set((s) => {
          if (s.past.length === 0) return {};
          const previous = s.past[s.past.length - 1]!;
          const newPast = s.past.slice(0, s.past.length - 1);
          return {
            past: newPast,
            future: [s.active, ...s.future],
            active: previous,
            // Deshacer siempre deja el árbol distinto del último guardado: el
            // autosave debe persistir también la reversión.
            isDirty: true,
          };
        }),

      redo: () =>
        set((s) => {
          if (s.future.length === 0) return {};
          const next = s.future[0]!;
          const newFuture = s.future.slice(1);
          return {
            past: [...s.past, s.active],
            future: newFuture,
            active: next,
            isDirty: true,
          };
        }),

      clearHistory: () => set({ past: [], future: [] }),

      // Guardar NO borra el historial: el usuario puede seguir deshaciendo y
      // rehaciendo a través de los guardados (el autosave persistirá la vuelta).
      setClean: () => set({ isDirty: false }),

      selectedMacroId: null,
      selectedMesoId: null,
      selectedMicroId: null,

      selectMacro: (macroId) =>
        set(() => ({
          selectedMacroId: macroId,
          selectedMesoId: null,
          selectedMicroId: null,
        })),

      selectMeso: (macroId, mesoId) =>
        set(() => ({
          selectedMacroId: macroId,
          selectedMesoId: mesoId,
          selectedMicroId: null,
        })),

      selectMicro: (macroId, mesoId, microId) =>
        set(() => ({
          selectedMacroId: macroId,
          selectedMesoId: mesoId,
          selectedMicroId: microId,
        })),

      // Renombrar toca solo el ÁRBOL. El nombre de la temporada (lista + slug) lo
      // lleva season-store: los componentes llaman también a `renameSeason`.
      setName: (name) => set((s) => pushHistory(s, { ...s.active, name })),

      renamePlanning: (planningId, name) =>
        set((s) => ({
          ...pushHistory(s, s.active.id === planningId ? { ...s.active, name } : s.active),
          planningsById: s.planningsById[planningId]
            ? {
                ...s.planningsById,
                [planningId]: { ...s.planningsById[planningId]!, name },
              }
            : s.planningsById,
        })),

      setRange: (startISO, endISO) =>
        set((s) =>
          pushHistory(
            s,
            rebuild({
              ...s.active,
              start_date: startISO,
              end_date: endISO,
            }),
          ),
        ),

      addMacrocycle: (macrocycle) =>
        set((s) => {
          const lastMacro = s.active.macrocycles[s.active.macrocycles.length - 1];
          const { start, end } = getNextMacroDates(s.active.start_date, lastMacro?.end_date);
          const macroStart = isoDate(start);
          const macroEnd = isoDate(end);

          const newMacro: Macrocycle = macrocycle ?? {
            id: newId('macro'),
            name: `Macrociclo ${s.active.macrocycles.length + 1}`,
            start_date: macroStart,
            end_date: macroEnd,
            objectives: [],
            mesocycles: [],
          };
          const newPlanningEnd = macroEnd > s.active.end_date ? macroEnd : s.active.end_date;
          return pushHistory(
            s,
            rebuild({
              ...s.active,
              end_date: newPlanningEnd,
              macrocycles: [...s.active.macrocycles, newMacro],
            }),
          );
        }),

      updateMacrocycle: (id, patch) =>
        set((s) =>
          pushHistory(
            s,
            rebuild({
              ...s.active,
              macrocycles: s.active.macrocycles.map((m) => (m.id === id ? { ...m, ...patch } : m)),
            }),
          ),
        ),

      removeMacrocycle: (id) =>
        set((s) =>
          pushHistory(
            s,
            rebuild({
              ...s.active,
              macrocycles: s.active.macrocycles.filter((m) => m.id !== id),
            }),
          ),
        ),

      addMesocycle: (macroId, mesocycle) =>
        set((s) => {
          const macroIndex = s.active.macrocycles.findIndex((m) => m.id === macroId);
          if (macroIndex < 0) return s;
          const macro = s.active.macrocycles[macroIndex]!;
          const lastMeso = macro.mesocycles[macro.mesocycles.length - 1];

          const { start, end } = getNextMesoDates(macro.start_date, lastMeso?.end_date);
          const mesoStart = isoDate(start);
          const mesoEnd = isoDate(end);

          const newMeso: Mesocycle = mesocycle ?? {
            id: newId('meso'),
            name: `Mesociclo ${macro.mesocycles.length + 1}`,
            type: 'preparation_general',
            start_date: mesoStart,
            end_date: mesoEnd,
            objectives: [],
            microcycles: [],
          };

          const newMacros = s.active.macrocycles.map((m) =>
            m.id === macroId
              ? {
                  ...m,
                  end_date: mesoEnd > m.end_date ? mesoEnd : m.end_date,
                  mesocycles: [...m.mesocycles, newMeso],
                }
              : m,
          );

          return pushHistory(
            s,
            rebuild({
              ...s.active,
              macrocycles: newMacros,
            }),
          );
        }),

      updateMesocycle: (macroId, mesoId, patch) =>
        set((s) =>
          pushHistory(
            s,
            rebuild({
              ...s.active,
              macrocycles: s.active.macrocycles.map((macro) => {
                if (macro.id !== macroId) return macro;
                return {
                  ...macro,
                  mesocycles: macro.mesocycles.map((meso) =>
                    meso.id === mesoId ? { ...meso, ...patch } : meso,
                  ),
                };
              }),
            }),
          ),
        ),

      removeMesocycle: (macroId, mesoId) =>
        set((s) =>
          pushHistory(
            s,
            rebuild({
              ...s.active,
              macrocycles: s.active.macrocycles.map((macro) => {
                if (macro.id !== macroId) return macro;
                return {
                  ...macro,
                  mesocycles: macro.mesocycles.filter((meso) => meso.id !== mesoId),
                };
              }),
            }),
          ),
        ),

      addMicrocycle: (macroId, mesoId, microcycle) =>
        set((s) => {
          const newMacros = s.active.macrocycles.map((macro) => {
            if (macro.id !== macroId) return macro;
            const newMesos = macro.mesocycles.map((meso) => {
              if (meso.id !== mesoId) return meso;
              const lastMicro = meso.microcycles[meso.microcycles.length - 1];
              const { start, end } = getNextMicroDates(meso.start_date, lastMicro?.end_date);
              const microStart = isoDate(start);
              const microEnd = isoDate(end);

              const newMicro: Microcycle = microcycle ?? {
                id: newId('micro'),
                name: `Microciclo ${meso.microcycles.length + 1}`,
                focus: 'volume',
                notes: '',
                start_date: microStart,
                end_date: microEnd,
                days: buildDays(microStart, microEnd),
              };
              const mesoEnd = microEnd > meso.end_date ? microEnd : meso.end_date;
              return {
                ...meso,
                end_date: mesoEnd,
                microcycles: [...meso.microcycles, newMicro],
              };
            });
            return { ...macro, mesocycles: newMesos };
          });

          return pushHistory(
            s,
            rebuild({
              ...s.active,
              macrocycles: newMacros,
            }),
          );
        }),

      updateMicrocycle: (macroId, mesoId, microId, patch) =>
        set((s) =>
          pushHistory(
            s,
            rebuild({
              ...s.active,
              macrocycles: s.active.macrocycles.map((macro) => {
                if (macro.id !== macroId) return macro;
                return {
                  ...macro,
                  mesocycles: macro.mesocycles.map((meso) => {
                    if (meso.id !== mesoId) return meso;
                    return {
                      ...meso,
                      microcycles: meso.microcycles.map((micro) =>
                        micro.id === microId ? { ...micro, ...patch } : micro,
                      ),
                    };
                  }),
                };
              }),
            }),
          ),
        ),

      removeMicrocycle: (macroId, mesoId, microId) =>
        set((s) =>
          pushHistory(
            s,
            rebuild({
              ...s.active,
              macrocycles: s.active.macrocycles.map((macro) => {
                if (macro.id !== macroId) return macro;
                return {
                  ...macro,
                  mesocycles: macro.mesocycles.map((meso) => {
                    if (meso.id !== mesoId) return meso;
                    return {
                      ...meso,
                      microcycles: meso.microcycles.filter((micro) => micro.id !== microId),
                    };
                  }),
                };
              }),
            }),
          ),
        ),

      addDay: (macroId, mesoId, microId) =>
        set((s) =>
          pushHistory(
            s,
            rebuild({
              ...s.active,
              macrocycles: s.active.macrocycles.map((macro) => {
                if (macro.id !== macroId) return macro;
                return {
                  ...macro,
                  mesocycles: macro.mesocycles.map((meso) => {
                    if (meso.id !== mesoId) return meso;
                    return {
                      ...meso,
                      microcycles: meso.microcycles.map((micro) => {
                        if (micro.id !== microId) return micro;
                        if (micro.days.length >= 21) return micro;
                        const lastDate =
                          micro.days.length > 0
                            ? parseISO(micro.days[micro.days.length - 1]!.date)
                            : parseISO(micro.start_date);
                        const newDate = addDays(lastDate, 1);
                        return {
                          ...micro,
                          end_date: isoDate(newDate),
                          days: [
                            ...micro.days,
                            {
                              id: newId('day'),
                              date: isoDate(newDate),
                              name: '',
                              notes: '',
                              sessions: [],
                            },
                          ],
                        };
                      }),
                    };
                  }),
                };
              }),
            }),
          ),
        ),

      removeDay: (macroId, mesoId, microId, dayId) =>
        set((s) =>
          pushHistory(
            s,
            rebuild({
              ...s.active,
              macrocycles: s.active.macrocycles.map((macro) => {
                if (macro.id !== macroId) return macro;
                return {
                  ...macro,
                  mesocycles: macro.mesocycles.map((meso) => {
                    if (meso.id !== mesoId) return meso;
                    return {
                      ...meso,
                      microcycles: meso.microcycles.map((micro) => {
                        if (micro.id !== microId) return micro;
                        // `micro` ya es `Microcycle`: el `as any` era una tirita del mismo
                        // find-replace, no un tipo que hiciera falta forzar.
                        if (micro.days.length <= 2) return micro;
                        const filtered = micro.days.filter((d) => d.id !== dayId);
                        const start = parseISO(micro.start_date);
                        const reseq = filtered.map((day, idx) => ({
                          ...day,
                          date: isoDate(addDays(start, idx)),
                        }));
                        const newEnd =
                          reseq.length > 0 ? reseq[reseq.length - 1]!.date : micro.start_date;
                        return { ...micro, end_date: newEnd, days: reseq };
                      }),
                    };
                  }),
                };
              }),
            }),
          ),
        ),

      updateDay: (macroId, mesoId, microId, dayId, patch) =>
        set((s) =>
          pushHistory(
            s,
            rebuild({
              ...s.active,
              macrocycles: s.active.macrocycles.map((macro) => {
                if (macro.id !== macroId) return macro;
                return {
                  ...macro,
                  mesocycles: macro.mesocycles.map((meso) => {
                    if (meso.id !== mesoId) return meso;
                    return {
                      ...meso,
                      microcycles: meso.microcycles.map((micro) => {
                        if (micro.id !== microId) return micro;
                        return {
                          ...micro,
                          days: micro.days.map((day) =>
                            day.id === dayId ? { ...day, ...patch } : day,
                          ),
                        };
                      }),
                    };
                  }),
                };
              }),
            }),
          ),
        ),

      addSession: (macroId, mesoId, microId, dayId, session) =>
        set((s) =>
          pushHistory(
            s,
            rebuild({
              ...s.active,
              macrocycles: s.active.macrocycles.map((macro) => {
                if (macro.id !== macroId) return macro;
                return {
                  ...macro,
                  mesocycles: macro.mesocycles.map((meso) => {
                    if (meso.id !== mesoId) return meso;
                    return {
                      ...meso,
                      microcycles: meso.microcycles.map((micro) => {
                        if (micro.id !== microId) return micro;
                        return {
                          ...micro,
                          days: micro.days.map((day) => {
                            if (day.id !== dayId) return day;
                            const newSession: Session = session ?? {
                              id: newId('sess'),
                              name: `Sesión ${day.sessions.length + 1}`,
                              type: 'endurance',
                              duration_min: 60,
                              intensity: 'moderate',
                              description: '',
                            };
                            return {
                              ...day,
                              sessions: [...day.sessions, newSession],
                            };
                          }),
                        };
                      }),
                    };
                  }),
                };
              }),
            }),
          ),
        ),

      setMicroZoneTime: (microId, zone, minutes) =>
        set((s) => {
          let updated = false;
          const nextMacrocycles = s.active.macrocycles.map((macro) => ({
            ...macro,
            mesocycles: macro.mesocycles.map((meso) => ({
              ...meso,
              microcycles: meso.microcycles.map((micro) => {
                if (micro.id === microId) {
                  const next = applyZoneTimeToMicro(micro, zone, minutes);
                  // No-op del helper (p. ej. micro sin días y zona sin sesiones):
                  // no hay que reconstruir ni apuntar historial.
                  if (next !== micro) updated = true;
                  return next;
                }
                return micro;
              }),
            })),
          }));
          return updated
            ? pushHistory(s, rebuild({ ...s.active, macrocycles: nextMacrocycles }))
            : {};
        }),

      updateSession: (macroId, mesoId, microId, dayId, sessionId, patch) =>
        set((s) =>
          pushHistory(
            s,
            rebuild({
              ...s.active,
              macrocycles: s.active.macrocycles.map((macro) => {
                if (macro.id !== macroId) return macro;
                return {
                  ...macro,
                  mesocycles: macro.mesocycles.map((meso) => {
                    if (meso.id !== mesoId) return meso;
                    return {
                      ...meso,
                      microcycles: meso.microcycles.map((micro) => {
                        if (micro.id !== microId) return micro;
                        return {
                          ...micro,
                          days: micro.days.map((day) => {
                            if (day.id !== dayId) return day;
                            return {
                              ...day,
                              sessions: day.sessions.map((sess) =>
                                sess.id === sessionId ? { ...sess, ...patch } : sess,
                              ),
                            };
                          }),
                        };
                      }),
                    };
                  }),
                };
              }),
            }),
          ),
        ),

      removeSession: (macroId, mesoId, microId, dayId, sessionId) =>
        set((s) =>
          pushHistory(
            s,
            rebuild({
              ...s.active,
              macrocycles: s.active.macrocycles.map((macro) => {
                if (macro.id !== macroId) return macro;
                return {
                  ...macro,
                  mesocycles: macro.mesocycles.map((meso) => {
                    if (meso.id !== mesoId) return meso;
                    return {
                      ...meso,
                      microcycles: meso.microcycles.map((micro) => {
                        if (micro.id !== microId) return micro;
                        return {
                          ...micro,
                          days: micro.days.map((day) => {
                            if (day.id !== dayId) return day;
                            return {
                              ...day,
                              sessions: day.sessions.filter((sess) => sess.id !== sessionId),
                            };
                          }),
                        };
                      }),
                    };
                  }),
                };
              }),
            }),
          ),
        ),

      reset: () =>
        set(() => ({
          active: buildInitialPlanning(),
          planningsById: {},
        })),
    }),
    {
      name: STORAGE_KEY,
      version: STORE_VERSION,
      migrate: safeMigrate<Partial<PlanningCreatorState>>({
        name: STORAGE_KEY,
        version: STORE_VERSION,
        migrations: {
          // v1 → v2 (F2): `availablePlannings` sale de este store (la identidad
          // de temporada la sirve el backend vía season-store). Los árboles
          // (`active`, `planningsById`) se conservan intactos.
          2: (persisted) => {
            if (!persisted || typeof persisted !== 'object') return persisted;
            const { availablePlannings: _dropped, ...rest } = persisted as Record<string, unknown>;
            return rest;
          },
          // v2 → v3: purga de la era mock. Si el árbol activo es el seed de demo
          // ('sample-*') no hay nada del usuario que conservar → defaults (el
          // backup lo hace safeMigrate). Si no, el árbol se conserva tal cual y
          // solo se filtran las claves 'sample-*' de planningsById.
          3: (persisted) => {
            if (!persisted || typeof persisted !== 'object') return persisted;
            const state = persisted as Partial<PlanningCreatorState>;
            if (state.active?.id.startsWith('sample-')) return {};
            const planningsById = Object.fromEntries(
              Object.entries(state.planningsById ?? {}).filter(([id]) => !id.startsWith('sample-')),
            );
            return { ...state, planningsById };
          },
        },
      }),
      partialize: (s) => ({
        active: s.active,
        planningsById: s.planningsById,
      }),
      onRehydrateStorage: () => (state) => {
        if (!state?.active) return;
        const rebuilt = rebuild(state.active);
        state.active = rebuilt;
        queueMicrotask(() => {
          usePlanningCreatorStore.setState({ active: rebuilt });
        });
      },
    },
  ),
);
