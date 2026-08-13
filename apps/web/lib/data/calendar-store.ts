'use client';

// R011 Calendar — store Zustand. Maneja la vista activa, el rango actual, los filtros,
// la sesión seleccionada y mutaciones in-memory (drag&drop, crear, editar). Cuando el
// backend exista, los setters se sustituyen por mutations TanStack Query sin cambiar UI.

import { create } from 'zustand';
import { getSessionsForRange } from './calendar-mocks';
import type {
  CalendarFilters,
  CalendarSession,
  CalendarView,
  DisplayMode,
  MetricsRange,
  WeeksVisible,
} from './calendar-types';
import { addDays, startOfWeek } from './calendar-utils';

const DEFAULT_RANGE_DAYS = 21;

function buildInitialSessions(): CalendarSession[] {
  const start = startOfWeek(new Date());
  const end = addDays(start, 70);
  return getSessionsForRange(start, end);
}

function getStableInitialDate(): Date {
  // Anclamos a las 12:00 del día actual local para que SSR/CSR coincidan en TZ con offset
  // (`new Date()` en server vs client puede caer en distinto día por offset UTC).
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0, 0);
}

interface CalendarStoreState {
  view: CalendarView;
  display: DisplayMode;
  weeksVisible: WeeksVisible;
  currentDate: Date;
  athleteId: string;
  seasonId: string;
  filters: CalendarFilters;
  selectedSessionId: string | null;
  metricsRange: MetricsRange;
  sessions: CalendarSession[];
  hydrated: boolean;

  // setters
  setView: (v: CalendarView) => void;
  setDisplay: (d: DisplayMode) => void;
  setWeeksVisible: (n: WeeksVisible) => void;
  setCurrentDate: (d: Date) => void;
  goToday: () => void;
  goPrev: () => void;
  goNext: () => void;
  setAthlete: (id: string) => void;
  setSeason: (id: string) => void;
  toggleSportFilter: (type: CalendarFilters['sports'][number]) => void;
  toggleStatusFilter: (status: CalendarFilters['statuses'][number]) => void;
  toggleSourceFilter: (source: CalendarFilters['sources'][number]) => void;
  resetFilters: () => void;
  selectSession: (id: string | null) => void;
  setMetricsRange: (r: MetricsRange) => void;

  // mutations
  moveSession: (sessionId: string, newDateISO: string) => void;
  addSession: (session: CalendarSession) => void;
  updateSession: (sessionId: string, patch: Partial<CalendarSession>) => void;
  removeSession: (sessionId: string) => void;
  hydrate: () => void;
}

const INITIAL_FILTERS: CalendarFilters = {
  sports: [],
  statuses: [],
  sources: [],
};

export const useCalendarStore = create<CalendarStoreState>()((set, get) => ({
  view: 'week',
  display: 'stacked',
  weeksVisible: 3,
  currentDate: getStableInitialDate(),
  athleteId: 'ath-marti',
  seasonId: 'season-2026-tri',
  filters: INITIAL_FILTERS,
  selectedSessionId: null,
  metricsRange: 'week',
  sessions: [],
  hydrated: false,

  setView: (v) => set({ view: v }),
  setDisplay: (d) => set({ display: d }),
  setWeeksVisible: (n) => set({ weeksVisible: n }),
  setCurrentDate: (d) => set({ currentDate: d }),
  goToday: () => set({ currentDate: new Date() }),
  goPrev: () => {
    const { view, weeksVisible, currentDate } = get();
    const stepDays =
      view === 'day'
        ? -1
        : view === 'week'
          ? -7 * weeksVisible
          : view === 'month'
            ? -30
            : view === 'year'
              ? -365
              : -DEFAULT_RANGE_DAYS;
    set({ currentDate: addDays(currentDate, stepDays) });
  },
  goNext: () => {
    const { view, weeksVisible, currentDate } = get();
    const stepDays =
      view === 'day'
        ? 1
        : view === 'week'
          ? 7 * weeksVisible
          : view === 'month'
            ? 30
            : view === 'year'
              ? 365
              : DEFAULT_RANGE_DAYS;
    set({ currentDate: addDays(currentDate, stepDays) });
  },
  setAthlete: (id) => set({ athleteId: id }),
  setSeason: (id) => set({ seasonId: id }),

  toggleSportFilter: (type) =>
    set((s) => ({
      filters: {
        ...s.filters,
        sports: s.filters.sports.includes(type)
          ? s.filters.sports.filter((t) => t !== type)
          : [...s.filters.sports, type],
      },
    })),
  toggleStatusFilter: (status) =>
    set((s) => ({
      filters: {
        ...s.filters,
        statuses: s.filters.statuses.includes(status)
          ? s.filters.statuses.filter((t) => t !== status)
          : [...s.filters.statuses, status],
      },
    })),
  toggleSourceFilter: (source) =>
    set((s) => ({
      filters: {
        ...s.filters,
        sources: s.filters.sources.includes(source)
          ? s.filters.sources.filter((t) => t !== source)
          : [...s.filters.sources, source],
      },
    })),
  resetFilters: () => set({ filters: INITIAL_FILTERS }),

  selectSession: (id) => set({ selectedSessionId: id }),
  setMetricsRange: (r) => set({ metricsRange: r }),

  moveSession: (sessionId, newDateISO) =>
    set((s) => ({
      sessions: s.sessions.map((sess) =>
        sess.id === sessionId ? { ...sess, date: newDateISO } : sess,
      ),
    })),
  addSession: (session) => set((s) => ({ sessions: [...s.sessions, session] })),
  updateSession: (sessionId, patch) =>
    set((s) => ({
      sessions: s.sessions.map((sess) => (sess.id === sessionId ? { ...sess, ...patch } : sess)),
    })),
  removeSession: (sessionId) =>
    set((s) => ({
      sessions: s.sessions.filter((sess) => sess.id !== sessionId),
      selectedSessionId: s.selectedSessionId === sessionId ? null : s.selectedSessionId,
    })),

  hydrate: () => {
    const state = get();
    if (state.hydrated) return;
    set({ sessions: buildInitialSessions(), hydrated: true });
  },
}));

export function applyFilters(
  sessions: CalendarSession[],
  filters: CalendarFilters,
): CalendarSession[] {
  return sessions.filter((s) => {
    if (filters.sports.length && !filters.sports.includes(s.type)) return false;
    if (filters.statuses.length && !filters.statuses.includes(s.status)) return false;
    if (filters.sources.length && !filters.sources.includes(s.source)) return false;
    return true;
  });
}
