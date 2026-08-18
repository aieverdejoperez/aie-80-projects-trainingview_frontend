'use client';

// Store local Zustand para el creador de plannings R013.
// Persistencia: localStorage (clave 'tv:planning:v1'). Cambio a backend = swap del setter
// por API call tipada (lib/api/contracts/r013.contract.ts), nada más.

import type {
  Day,
  Macrocycle,
  Mesocycle,
  Microcycle,
  Planning,
  Session,
} from '@/features/planning';
import { safeMigrate } from '@/shared/persist/safe-persist';
import { addDays, differenceInDays, format, isAfter, parseISO } from 'date-fns';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const STORAGE_KEY = 'tv:planning:v1';

const isoDate = (d: Date) => format(d, 'yyyy-MM-dd');

const newId = (prefix: string) =>
  `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

export interface PlanningState {
  // Active planning (el que se edita en pantalla)
  active: Planning;

  // Lista de plannings disponibles en el selector superior
  availablePlannings: Array<Pick<Planning, 'id' | 'name'>>;

  // Selección compartida macro/meso/micro. Vive en el store para que la
  // gráfica del roadmap (SeasonRoadmap) y el editor (PlanningEditor) estén
  // sincronizados: click en una barra del Gantt selecciona la fila
  // correspondiente del editor de columnas, y viceversa.
  selectedMacroId: string | null;
  selectedMesoId: string | null;
  selectedMicroId: string | null;
  selectMacro: (macroId: string | null) => void;
  selectMeso: (macroId: string, mesoId: string | null) => void;
  selectMicro: (macroId: string, mesoId: string, microId: string | null) => void;

  // === SETTERS PLANNING ===
  setName: (name: string) => void;
  /** Renombra cualquier planning del listado (no solo el activo). */
  renamePlanning: (planningId: string, name: string) => void;
  setRange: (startISO: string, endISO: string) => void;

  // === MACROCYCLES ===
  addMacrocycle: () => void;
  updateMacrocycle: (id: string, patch: Partial<Macrocycle>) => void;
  removeMacrocycle: (id: string) => void;

  // === MESOCYCLES ===
  addMesocycle: (macroId: string) => void;
  updateMesocycle: (macroId: string, mesoId: string, patch: Partial<Mesocycle>) => void;
  removeMesocycle: (macroId: string, mesoId: string) => void;

  // === MICROCYCLES ===
  addMicrocycle: (macroId: string, mesoId: string) => void;
  updateMicrocycle: (
    macroId: string,
    mesoId: string,
    microId: string,
    patch: Partial<Microcycle>,
  ) => void;
  removeMicrocycle: (macroId: string, mesoId: string, microId: string) => void;

  // === DAYS ===
  // Límites canónicos: micro tiene mínimo 2 días y máximo 21 días.
  addDay: (macroId: string, mesoId: string, microId: string) => void;
  removeDay: (macroId: string, mesoId: string, microId: string, dayId: string) => void;
  updateDay: (
    macroId: string,
    mesoId: string,
    microId: string,
    dayId: string,
    patch: Partial<Day>,
  ) => void;

  // === SESSIONS ===
  addSession: (macroId: string, mesoId: string, microId: string, dayId: string) => void;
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

  // === RESET ===
  reset: () => void;
}

function buildDays(startISO: string, endISO: string): Day[] {
  const start = parseISO(startISO);
  const end = parseISO(endISO);
  const days: Day[] = [];
  let cursor = start;
  let i = 0;
  // Cap a 21 — máximo canónico de días por microciclo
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

// ─────────────────────────────────────────────────────────────────────────────
// Sincronización jerárquica TEMPORADA → MACRO → MESO → MICRO → DÍA
//
// MODELO densamente continuo (sin huecos):
//   - Los hermanos del MISMO nivel están SIEMPRE pegados (start_n = end_(n-1)+1).
//   - Cada padre = max(rango declarado, último hijo). Si los hijos crecen, el
//     padre crece. Si los hijos se reducen, el padre se reduce a su declaración.
//   - La duración de cada elemento (end - start) se PRESERVA al recolocarse;
//     solo cambian las posiciones absolutas.
//   - Si crece un meso/micro y el siguiente macro/meso le pisa, ese siguiente
//     se desplaza a la derecha (auto-cascade).
//   - Si se borra un elemento, los siguientes se desplazan a la izquierda.
//
// `rebuild()` hace UNA pasada O(n) sobre todo el árbol. Es idempotente: aplicar
// dos veces da el mismo resultado.
// ─────────────────────────────────────────────────────────────────────────────

/** Si el rango cambia, regenera los días preservando sesiones por fecha. */
function reconcileMicro(micro: Microcycle): Microcycle {
  const expectedDays = buildDays(micro.start_date, micro.end_date);
  const byDate = new Map(micro.days.map((d) => [d.date, d]));
  return {
    ...micro,
    days: expectedDays.map((expected) => byDate.get(expected.date) ?? expected),
  };
}

/** Duración en días (inclusive ambos extremos: 1 día si start === end). */
function durationDays(startISO: string, endISO: string): number {
  return Math.max(0, differenceInDays(parseISO(endISO), parseISO(startISO)));
}

/**
 * rebuild — política densamente continua y elástica.
 *
 *   Padre CON hijos  → end = último hijo (se contrae si los hijos se reducen,
 *                      se expande si los hijos crecen). La duración declarada
 *                      se ignora; los hijos mandan.
 *   Padre SIN hijos  → end = start + duración_declarada (preserva el default
 *                      o la edición manual del usuario).
 *
 * Excepción TEMPORADA: solo se EXPANDE, nunca contrae por debajo del rango
 * declarado por el usuario. Esto preserva la intención de "cubrir todo el
 * año natural" aunque solo se planifiquen unos meses.
 */
function rebuild(planning: Planning): Planning {
  const seasonStart = parseISO(planning.start_date ?? isoDate(new Date()));
  let seasonCursor = seasonStart;

  const macros: Macrocycle[] = planning.macrocycles.map((macro) => {
    const macroStart = seasonCursor;
    const macroDeclaredDuration = durationDays(macro.start_date, macro.end_date);
    let mesoCursor = macroStart;

    const mesos: Mesocycle[] = macro.mesocycles.map((meso) => {
      const mesoStart = mesoCursor;
      const mesoDeclaredDuration = durationDays(meso.start_date, meso.end_date);
      let microCursor = mesoStart;

      const micros: Microcycle[] = meso.microcycles.map((micro) => {
        const microStart = microCursor;
        const microDuration = durationDays(micro.start_date, micro.end_date);
        const microEnd = addDays(microStart, microDuration);
        microCursor = addDays(microEnd, 1);
        return reconcileMicro({
          ...micro,
          start_date: isoDate(microStart),
          end_date: isoDate(microEnd),
        });
      });

      // Meso end: con micros → último micro · sin micros → declared
      const mesoEnd =
        micros.length > 0
          ? parseISO(micros[micros.length - 1]?.end_date!)
          : addDays(mesoStart, mesoDeclaredDuration);

      mesoCursor = addDays(mesoEnd, 1);

      return {
        ...meso,
        start_date: isoDate(mesoStart),
        end_date: isoDate(mesoEnd),
        microcycles: micros,
      };
    });

    // Macro end: con mesos → último meso · sin mesos → declared
    const macroEnd =
      mesos.length > 0
        ? parseISO(mesos[mesos.length - 1]?.end_date!)
        : addDays(macroStart, macroDeclaredDuration);

    seasonCursor = addDays(macroEnd, 1);

    return {
      ...macro,
      start_date: isoDate(macroStart),
      end_date: isoDate(macroEnd),
      mesocycles: mesos,
    };
  });

  // Season end: solo se expande sobre lo declarado, nunca contrae
  const declaredSeasonEnd = (() => {
    const end = parseISO(planning.end_date ?? isoDate(new Date()));
    if (end < seasonStart) {
      const fallback = new Date(seasonStart);
      fallback.setFullYear(fallback.getFullYear() + 1);
      return fallback;
    }
    return end;
  })();
  const childrenSeasonEnd =
    macros.length > 0 ? parseISO(macros[macros.length - 1]?.end_date!) : declaredSeasonEnd;
  const seasonEnd = isAfter(childrenSeasonEnd, declaredSeasonEnd)
    ? childrenSeasonEnd
    : declaredSeasonEnd;

  return {
    ...planning,
    start_date: isoDate(seasonStart),
    end_date: isoDate(seasonEnd),
    macrocycles: macros,
  };
}

function buildInitialPlanning(): Planning {
  const today = new Date();
  const seasonStart = new Date(today.getFullYear(), 0, 1);
  const seasonEnd = new Date(today.getFullYear(), 11, 31);
  return {
    id: newId('plan'),
    name: 'Planning anual triatlón 2026',
    start_date: isoDate(seasonStart),
    end_date: isoDate(seasonEnd),
    macrocycles: [],
    is_active: true,
    discipline_summary: [],
  };
}

const INITIAL_AVAILABLE: Array<Pick<Planning, 'id' | 'name'>> = [
  { id: 'sample-1', name: 'Planning anual triatlón 2026' },
  { id: 'sample-2', name: 'Pretemporada running 2026' },
];

export const usePlanningStore = create<PlanningState>()(
  persist(
    (set) => ({
      active: buildInitialPlanning(),
      availablePlannings: INITIAL_AVAILABLE,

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

      setName: (name) =>
        set((s) => ({
          active: { ...s.active, name },
          // Mantén sincronizado el dropdown de plannings disponibles para
          // que el rename sea instantáneamente visible en el selector.
          availablePlannings: s.availablePlannings.map((p) =>
            p.id === s.active.id ? { ...p, name } : p,
          ),
        })),

      renamePlanning: (planningId, name) =>
        set((s) => ({
          // Si el planning renombrado es el activo, también actualizamos
          // `active.name` para reflejar el cambio en toda la UI sin tener
          // que recargar.
          active: s.active.id === planningId ? { ...s.active, name } : s.active,
          availablePlannings: s.availablePlannings.map((p) =>
            p.id === planningId ? { ...p, name } : p,
          ),
        })),
      setRange: (startISO, endISO) =>
        set((s) => ({
          active: rebuild({
            ...s.active,
            start_date: startISO,
            end_date: endISO,
          }),
        })),

      addMacrocycle: () =>
        set((s) => {
          // Default 84d (12 sem). rebuild() recoloca todos los hermanos pegados.
          const newMacro: Macrocycle = {
            id: newId('macro'),
            name: `Macrociclo ${s.active.macrocycles.length + 1}`,
            start_date: '0000-01-01', // placeholder, rebuild recalcula
            end_date: '0000-01-01', // placeholder
            objectives: [],
            mesocycles: [],
          };
          // Inyectamos duración real vía un meta para que rebuild la respete.
          // Placeholder simple: usar un rango temporal cualquiera con duración 84d.
          newMacro.start_date = s.active.end_date ?? isoDate(new Date());
          newMacro.end_date = isoDate(
            addDays(parseISO(s.active.end_date ?? isoDate(new Date())), 83),
          );
          return {
            active: rebuild({
              ...s.active,
              macrocycles: [...s.active.macrocycles, newMacro],
            }),
          };
        }),

      updateMacrocycle: (id, patch) =>
        set((s) => ({
          active: rebuild({
            ...s.active,
            macrocycles: s.active.macrocycles.map((m) => (m.id === id ? { ...m, ...patch } : m)),
          }),
        })),

      removeMacrocycle: (id) =>
        set((s) => ({
          active: rebuild({
            ...s.active,
            macrocycles: s.active.macrocycles.filter((m) => m.id !== id),
          }),
        })),

      addMesocycle: (macroId) =>
        set((s) => ({
          active: rebuild({
            ...s.active,
            macrocycles: s.active.macrocycles.map((macro) => {
              if (macro.id !== macroId) return macro;
              // Default 28d (4 sem). rebuild lo coloca pegado al último meso.
              const lastMeso = macro.mesocycles[macro.mesocycles.length - 1];
              const startAnchor = lastMeso
                ? addDays(parseISO(lastMeso.end_date), 1)
                : parseISO(macro.start_date);
              const newMeso: Mesocycle = {
                id: newId('meso'),
                name: `Mesociclo ${macro.mesocycles.length + 1}`,
                type: 'preparation_general',
                start_date: isoDate(startAnchor),
                end_date: isoDate(addDays(startAnchor, 27)),
                objectives: [],
                microcycles: [],
              };
              return { ...macro, mesocycles: [...macro.mesocycles, newMeso] };
            }),
          }),
        })),

      updateMesocycle: (macroId, mesoId, patch) =>
        set((s) => ({
          active: rebuild({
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
        })),

      removeMesocycle: (macroId, mesoId) =>
        set((s) => ({
          active: rebuild({
            ...s.active,
            macrocycles: s.active.macrocycles.map((macro) => {
              if (macro.id !== macroId) return macro;
              return {
                ...macro,
                mesocycles: macro.mesocycles.filter((meso) => meso.id !== mesoId),
              };
            }),
          }),
        })),

      addMicrocycle: (macroId, mesoId) =>
        set((s) => ({
          active: rebuild({
            ...s.active,
            macrocycles: s.active.macrocycles.map((macro) => {
              if (macro.id !== macroId) return macro;
              return {
                ...macro,
                mesocycles: macro.mesocycles.map((meso) => {
                  if (meso.id !== mesoId) return meso;
                  // Default 7d (1 sem). rebuild lo pega al último micro.
                  const lastMicro = meso.microcycles[meso.microcycles.length - 1];
                  const startAnchor = lastMicro
                    ? addDays(parseISO(lastMicro.end_date), 1)
                    : parseISO(meso.start_date);
                  const microStart = isoDate(startAnchor);
                  const microEnd = isoDate(addDays(startAnchor, 6));
                  const newMicro: Microcycle = {
                    id: newId('micro'),
                    name: `Microciclo ${meso.microcycles.length + 1}`,
                    focus: 'volume',
                    notes: '',
                    start_date: microStart,
                    end_date: microEnd,
                    days: buildDays(microStart, microEnd),
                  };
                  return {
                    ...meso,
                    microcycles: [...meso.microcycles, newMicro],
                  };
                }),
              };
            }),
          }),
        })),

      updateMicrocycle: (macroId, mesoId, microId, patch) =>
        set((s) => ({
          active: rebuild({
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
        })),

      removeMicrocycle: (macroId, mesoId, microId) =>
        set((s) => ({
          active: rebuild({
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
        })),

      addDay: (macroId, mesoId, microId) =>
        set((s) => ({
          active: rebuild({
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
                      // Cap superior: 21 días por microciclo
                      if (micro.days.length >= 21) return micro;
                      const lastDate =
                        micro.days.length > 0
                          ? parseISO(micro.days[micro.days.length - 1]?.date ?? '')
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
        })),

      removeDay: (macroId, mesoId, microId, dayId) =>
        set((s) => ({
          active: rebuild({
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
                      // Cap inferior: 2 días por microciclo
                      // biome-ignore lint/suspicious/noExplicitAny: Temporary fix for TS error
                      if (micro.days.length <= 2) return micro as any;
                      const filtered = micro.days.filter((d) => d.id !== dayId);
                      // Re-secuenciar fechas para mantener continuidad sin huecos
                      const start = parseISO(micro.start_date);
                      const reseq = filtered.map((day, idx) => ({
                        ...day,
                        date: isoDate(addDays(start, idx)),
                      }));
                      const newEnd =
                        reseq.length > 0 ? reseq[reseq.length - 1]?.date : micro.start_date;
                      return {
                        ...micro,
                        end_date: newEnd,
                        days: reseq,
                      };
                    }),
                  };
                }),
              };
            }),
          }),
        })),

      updateDay: (macroId, mesoId, microId, dayId, patch) =>
        set((s) => ({
          active: {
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
          },
        })),

      addSession: (macroId, mesoId, microId, dayId) =>
        set((s) => ({
          active: {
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
                          const newSession: Session = {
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
          },
        })),

      updateSession: (macroId, mesoId, microId, dayId, sessionId, patch) =>
        set((s) => ({
          active: {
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
          },
        })),

      removeSession: (macroId, mesoId, microId, dayId, sessionId) =>
        set((s) => ({
          active: {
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
          },
        })),

      reset: () =>
        set(() => ({
          active: buildInitialPlanning(),
          availablePlannings: INITIAL_AVAILABLE,
        })),
    }),
    {
      name: STORAGE_KEY,
      version: 1,
      // Backup + fail-open ante versión desconocida o downgrade (sin pasos:
      // v1 es la única versión con shape conocido; NO subir sin migración).
      migrate: safeMigrate<Partial<PlanningState>>({
        name: STORAGE_KEY,
        version: 1,
      }),
      // La selección NO se persiste — al recargar arranca limpia y los
      // useEffect del editor auto-seleccionan el primer item disponible.
      partialize: (s) => ({
        active: s.active,
        availablePlannings: s.availablePlannings,
      }),
      // Tras hidratar desde localStorage, normalizar siempre el árbol para
      // garantizar que no haya huecos ni solapamientos heredados.
      // Diferimos al siguiente tick para que setState dispare la persistencia.
      onRehydrateStorage: () => (state) => {
        if (!state?.active) return;
        const rebuilt = rebuild(state.active);
        // Mutación in-place para hidratación inmediata
        state.active = rebuilt;
        // Forzamos re-persist en el siguiente tick
        queueMicrotask(() => {
          usePlanningStore.setState({ active: rebuilt });
        });
      },
    },
  ),
);
