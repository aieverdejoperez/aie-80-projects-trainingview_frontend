'use client';

import { addDays, differenceInDays, format, isAfter, parseISO } from 'date-fns';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  Day,
  MacrocycleCreator as Macrocycle,
  MesocycleCreator as Mesocycle,
  MicrocycleCreator as Microcycle,
  PlanningCreator as Planning,
  PlanningMode,
  Session,
  Sport,
} from './api/contracts/planning-creator.contract';

const STORAGE_KEY = 'tv:planning-creator:v1';

const isoDate = (d: Date) => format(d, 'yyyy-MM-dd');

const newId = (prefix: string) =>
  `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

export interface PlanningCreatorState {
  active: Planning;
  availablePlannings: Array<Pick<Planning, 'id' | 'name' | 'sport'>>;

  selectedMacroId: string | null;
  selectedMesoId: string | null;
  selectedMicroId: string | null;
  selectMacro: (macroId: string | null) => void;
  selectMeso: (macroId: string, mesoId: string | null) => void;
  selectMicro: (macroId: string, mesoId: string, microId: string | null) => void;

  setName: (name: string) => void;
  renamePlanning: (planningId: string, name: string) => void;
  setSport: (sport: Sport) => void;
  setMode: (mode: PlanningMode) => void;
  setRange: (startISO: string, endISO: string) => void;

  addMacrocycle: () => void;
  updateMacrocycle: (id: string, patch: Partial<Macrocycle>) => void;
  removeMacrocycle: (id: string) => void;

  addMesocycle: (macroId: string) => void;
  updateMesocycle: (macroId: string, mesoId: string, patch: Partial<Mesocycle>) => void;
  removeMesocycle: (macroId: string, mesoId: string) => void;

  addMicrocycle: (macroId: string, mesoId: string) => void;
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

  reset: () => void;
}

function buildDays(startISO: string, endISO: string): Day[] {
  const start = parseISO(startISO);
  const end = parseISO(endISO);
  const days: Day[] = [];
  let cursor = start;
  let i = 0;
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

function durationDays(startISO: string, endISO: string): number {
  return Math.max(0, differenceInDays(parseISO(endISO), parseISO(startISO)));
}

function rebuild(planning: Planning): Planning {
  const seasonStart = parseISO(planning.start_date);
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

      const mesoEnd =
        micros.length > 0
          ? parseISO(micros[micros.length - 1]!.end_date)
          : addDays(mesoStart, mesoDeclaredDuration);

      mesoCursor = addDays(mesoEnd, 1);

      return {
        ...meso,
        start_date: isoDate(mesoStart),
        end_date: isoDate(mesoEnd),
        microcycles: micros,
      };
    });

    const macroEnd =
      mesos.length > 0
        ? parseISO(mesos[mesos.length - 1]!.end_date)
        : addDays(macroStart, macroDeclaredDuration);

    seasonCursor = addDays(macroEnd, 1);

    return {
      ...macro,
      start_date: isoDate(macroStart),
      end_date: isoDate(macroEnd),
      mesocycles: mesos,
    };
  });

  const declaredSeasonEnd = parseISO(planning.end_date);
  const childrenSeasonEnd =
    macros.length > 0 ? parseISO(macros[macros.length - 1]!.end_date) : declaredSeasonEnd;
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
    sport: 'triathlon',
    mode: 'competitions',
    start_date: isoDate(seasonStart),
    end_date: isoDate(seasonEnd),
    macrocycles: [],
  };
}

const INITIAL_AVAILABLE: Array<Pick<Planning, 'id' | 'name' | 'sport'>> = [
  { id: 'sample-1', name: 'Planning anual triatlón 2026', sport: 'triathlon' },
  { id: 'sample-2', name: 'Pretemporada running 2026', sport: 'running' },
];

export const usePlanningCreatorStore = create<PlanningCreatorState>()(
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
          availablePlannings: s.availablePlannings.map((p) =>
            p.id === s.active.id ? { ...p, name } : p,
          ),
        })),

      renamePlanning: (planningId, name) =>
        set((s) => ({
          active: s.active.id === planningId ? { ...s.active, name } : s.active,
          availablePlannings: s.availablePlannings.map((p) =>
            p.id === planningId ? { ...p, name } : p,
          ),
        })),

      setSport: (sport) => set((s) => ({ active: { ...s.active, sport } })),

      setMode: (mode) => set((s) => ({ active: { ...s.active, mode } })),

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
          const newMacro: Macrocycle = {
            id: newId('macro'),
            name: `Macrociclo ${s.active.macrocycles.length + 1}`,
            start_date: s.active.end_date,
            end_date: isoDate(addDays(parseISO(s.active.end_date), 83)),
            objectives: '',
            type: 'annual',
            mesocycles: [],
          };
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
                  return { ...meso, microcycles: [...meso.microcycles, newMicro] };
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
                          return { ...day, sessions: [...day.sessions, newSession] };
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
      partialize: (s) => ({
        active: s.active,
        availablePlannings: s.availablePlannings,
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
