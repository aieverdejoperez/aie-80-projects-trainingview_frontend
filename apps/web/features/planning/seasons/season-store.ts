'use client';

import { useEffect, useMemo } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { Sport } from './api/contracts/_shared';
import { useSeasonListQuery } from './api/queries';
import { usePlanningCreatorStore } from './store';

export interface SeasonRef {
  id: string;
  name: string;
  sport: Sport;
  active_planning_id?: string;
}

const STORAGE_KEY = 'tv:season:v1';
export const DEFAULT_SEASON_ID = 'sample-1';
const MOCK_SEASONS_SEED = process.env.NEXT_PUBLIC_MOCK_API === 'true';

const INITIAL_SEASONS: SeasonRef[] = MOCK_SEASONS_SEED
  ? [
      { id: 'sample-1', name: 'Planning anual triatlón 2026', sport: 'triathlon' },
      { id: 'sample-2', name: 'Pretemporada running 2026', sport: 'running' },
    ]
  : [];

const INITIAL_ACTIVE_SEASON_ID = MOCK_SEASONS_SEED ? DEFAULT_SEASON_ID : '';
const EMPTY_SEASONS: SeasonRef[] = [];

export interface SeasonStoreState {
  seasons: SeasonRef[];
  activeSeasonId: string;
  hydrated: boolean;
  ownerUserId: string | null;
  setSeasons: (seasons: SeasonRef[], ownerUserId?: string | null) => void;
  clearSeasonSession: () => void;
  setActiveSeason: (seasonId: string) => void;
  upsertSeason: (season: SeasonRef) => void;
  renameSeason: (seasonId: string, name: string) => void;
}

export const useSeasonStore = create<SeasonStoreState>()(
  persist(
    (set) => ({
      seasons: INITIAL_SEASONS,
      activeSeasonId: INITIAL_ACTIVE_SEASON_ID,
      hydrated: false,
      ownerUserId: null,

      setSeasons: (seasons, ownerUserId = null) =>
        set((s) => ({
          seasons,
          hydrated: true,
          ownerUserId,
          activeSeasonId: seasons.some((x) => x.id === s.activeSeasonId)
            ? s.activeSeasonId
            : (seasons[0]?.id ?? ''),
        })),

      clearSeasonSession: () => {
        usePlanningCreatorStore.getState().reset();
        if (typeof window !== 'undefined') window.localStorage.removeItem(STORAGE_KEY);
        set({
          seasons: [],
          activeSeasonId: '',
          hydrated: false,
          ownerUserId: null,
        });
      },

      setActiveSeason: (seasonId) =>
        set((s) => {
          if (seasonId === s.activeSeasonId) return {};
          const ref = s.seasons.find((x) => x.id === seasonId);
          if (!ref) return {};
          usePlanningCreatorStore.getState().setActivePlanning(ref);
          return { activeSeasonId: seasonId };
        }),

      upsertSeason: (season) =>
        set((s) => ({
          seasons: s.seasons.some((x) => x.id === season.id)
            ? s.seasons.map((x) => (x.id === season.id ? { ...x, ...season } : x))
            : [...s.seasons, season],
        })),

      renameSeason: (seasonId, name) =>
        set((s) => ({
          seasons: s.seasons.map((x) => (x.id === seasonId ? { ...x, name } : x)),
        })),
    }),
    {
      name: STORAGE_KEY,
      version: 1,
      merge: (persistedState, currentState) => {
        const cached = persistedState as Partial<SeasonStoreState>;
        if (!cached.seasons?.length && !cached.activeSeasonId) return currentState;
        return { ...currentState, ...cached };
      },
      partialize: (s) => ({
        seasons: s.seasons,
        activeSeasonId: s.activeSeasonId,
      }),
    },
  ),
);

export function useOwnedSeasons(userId?: string | null): SeasonRef[] {
  const seasons = useSeasonStore((s) => s.seasons);
  const ownerUserId = useSeasonStore((s) => s.ownerUserId);
  return userId === undefined || ownerUserId === null || ownerUserId === userId
    ? seasons
    : EMPTY_SEASONS;
}

export function useSeasonsHydrated(userId?: string | null): boolean {
  const hydrated = useSeasonStore((s) => s.hydrated);
  const ownerUserId = useSeasonStore((s) => s.ownerUserId);
  return hydrated && (userId === undefined || ownerUserId === userId);
}

export function useActiveSeason(userId?: string | null): SeasonRef {
  const activeSeasonId = useSeasonStore((s) => s.activeSeasonId);
  const ownerUserId = useSeasonStore((s) => s.ownerUserId);
  const seasons = useSeasonStore((s) => s.seasons);
  const belongsToAnotherUser =
    userId !== undefined && ownerUserId !== null && ownerUserId !== userId;
  const visibleSeasons = belongsToAnotherUser ? EMPTY_SEASONS : seasons;
  const visibleActiveId = belongsToAnotherUser ? '' : activeSeasonId;

  return useMemo(
    () =>
      visibleSeasons.find((s) => s.id === activeSeasonId) ?? {
        id: visibleActiveId,
        name: '',
        sport: 'running',
      },
    [activeSeasonId, visibleActiveId, visibleSeasons],
  );
}

export function useHydrateSeasons(userId: string | null = null) {
  const query = useSeasonListQuery(userId);
  const setSeasons = useSeasonStore((s) => s.setSeasons);
  const clearSeasonSession = useSeasonStore((s) => s.clearSeasonSession);
  const ownerUserId = useSeasonStore((s) => s.ownerUserId);

  useEffect(() => {
    if (!userId) return;
    if (ownerUserId !== null && ownerUserId !== userId) {
      clearSeasonSession();
    }
    if (!query.data) return;
    setSeasons(
      query.data.seasons.map((s) => ({
        id: s.id,
        name: s.name,
        sport: s.sport,
        active_planning_id: s.active_planning_id,
      })),
      userId,
    );
  }, [clearSeasonSession, ownerUserId, query.data, setSeasons, userId]);

  return query;
}
