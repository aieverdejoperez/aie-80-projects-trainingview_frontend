'use client';

import { useActiveRoleStore } from '@/lib/nav/active-role';
import { useEffect, useMemo } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { Subject } from '@/lib/coaching/subject';
import { isEntityMatchSlug } from '@/lib/slug/entity-slug';
import { isRealAppModule } from '@/shared/auth/real-app-modules';
import { safeMigrate } from '@/shared/persist/safe-persist';

import { useSeasonListQuery } from './api/queries';
import { usePlanningCreatorStore } from './store';

export interface SeasonRef {
  id: string;
  name: string;
  sportId?: string;
  start_date?: string;
  /** `null` = temporada ABIERTA (sin fin); `undefined` = todavía no hidratada. */
  end_date?: string | null;
  active_planning_id?: string;
  athlete_id?: string | null;
  group_id?: string | null;
  /**
   * `activa` · `borrador` · `completada` · `archivada`.
   *
   * ─────────────────────────────────────────────────────────────────────────
   * SE PERDIA AQUI, Y ESE ERA EL FALLO
   *
   * `SeasonSchema` lo trae desde siempre (`api/contracts/_shared.ts:306`) y este
   * almacen lo TIRABA al mapear la lista. Consecuencia medida el 30-08-2026: una
   * temporada recien creada nace en `borrador` (`TrainingEfModels.cs:44`), el inicio
   * solo pinta la que este en `activa` (`GetTrainingOverview.cs:34`), y como aqui no
   * se sabia en que estado esta ninguna, NO HABIA FORMA de enseñarlo ni de cambiarlo.
   * El hueco del inicio decia «abrela y activala» y esa accion no existia en ninguna
   * pantalla: `useSetSeasonStatusMutation` estaba escrito y no lo llamaba nadie.
   */
  status?: 'activa' | 'borrador' | 'completada' | 'archivada';
}

const STORAGE_KEY = 'tv:season:v1';
// Sube SOLO cuando cambie el shape/semántica de lo persistido (no por deploy).
// Cada salto añade su paso en `migrations` del safeMigrate de abajo.
const STORE_VERSION = 2;
export const DEFAULT_SEASON_ID = 'sample-1';
// Los seeds sample-* solo tienen sentido con el módulo planning MOCKEADO: con
// planning real contaminan el estado con ids que el backend no conoce (y las
// pantallas disparan peticiones a temporadas inexistentes).
const MOCK_SEASONS_SEED =
  process.env.NEXT_PUBLIC_MOCK_API === 'true' && !isRealAppModule('planning');

const INITIAL_SEASONS: SeasonRef[] = MOCK_SEASONS_SEED
  ? [
      { id: 'sample-1', name: 'Planning anual triatlón 2026' },
      { id: 'sample-2', name: 'Pretemporada running 2026' },
    ]
  : [];

const INITIAL_ACTIVE_SEASON_ID = MOCK_SEASONS_SEED ? DEFAULT_SEASON_ID : '';
const EMPTY_SEASONS: SeasonRef[] = [];

export interface SeasonStoreState {
  seasons: SeasonRef[];
  activeSeasonId: string;
  hydrated: boolean;
  error: string | null;
  ownerUserId: string | null;
  setSeasons: (seasons: SeasonRef[], ownerUserId?: string | null) => void;
  setError: (error: string | null) => void;
  clearSeasonSession: () => void;
  setActiveSeason: (seasonId: string) => void;
  upsertSeason: (season: SeasonRef) => void;
  renameSeason: (seasonId: string, name: string) => void;
  removeSeason: (seasonId: string) => void;
}

export const useSeasonStore = create<SeasonStoreState>()(
  persist(
    (set) => ({
      seasons: INITIAL_SEASONS,
      activeSeasonId: INITIAL_ACTIVE_SEASON_ID,
      hydrated: false,
      error: null,
      ownerUserId: null,

      setSeasons: (seasons, ownerUserId = null) =>
        set((s) => ({
          seasons,
          hydrated: true,
          error: null,
          ownerUserId,
          activeSeasonId: seasons.some((x) => x.id === s.activeSeasonId)
            ? s.activeSeasonId
            : (seasons[0]?.id ?? ''),
        })),

      setError: (error) => set({ error, hydrated: true }),

      clearSeasonSession: () => {
        usePlanningCreatorStore.getState().reset();
        if (typeof window !== 'undefined') window.localStorage.removeItem(STORAGE_KEY);
        set({
          seasons: [],
          activeSeasonId: '',
          hydrated: false,
          error: null,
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

      removeSeason: (seasonId) =>
        set((s) => ({
          seasons: s.seasons.filter((x) => x.id !== seasonId),
        })),
    }),
    {
      name: STORAGE_KEY,
      version: STORE_VERSION,
      // Backup + fail-open ante versión desconocida o downgrade: sin esto,
      // un bump de version descarta el estado del cliente en silencio.
      migrate: safeMigrate<Partial<SeasonStoreState>>({
        name: STORAGE_KEY,
        version: STORE_VERSION,
        migrations: {
          // v1 → v2: purga las temporadas seed de la era mock ('sample-*') que
          // quedaron persistidas — con planning real disparaban peticiones a ids
          // inexistentes en el backend — y re-ancla la activa si apuntaba a una
          // purgada (primer id restante o '').
          2: (persisted) => {
            if (!persisted || typeof persisted !== 'object') return persisted;
            const state = persisted as Partial<SeasonStoreState>;
            const seasons = (state.seasons ?? []).filter((x) => !x.id.startsWith('sample-'));
            const activeSeasonId = seasons.some((x) => x.id === state.activeSeasonId)
              ? (state.activeSeasonId as string)
              : (seasons[0]?.id ?? '');
            return { ...state, seasons, activeSeasonId };
          },
        },
      }),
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

export function useSubjectSeasons(subject: Subject, userId?: string | null): SeasonRef[] {
  const seasons = useOwnedSeasons(userId);
  const ownerUserId = useSeasonStore((s) => s.ownerUserId);
  const effectiveUserId = userId ?? ownerUserId;
  const activeRole = useActiveRoleStore((s) => s.role);

  return useMemo(() => {
    if (subject.kind === 'athlete') {
      return seasons.filter((s) =>
        Boolean(s.athlete_id && isEntityMatchSlug(s.athlete_id, subject.id)),
      );
    }
    if (subject.kind === 'group') {
      return seasons.filter((s) =>
        Boolean(s.group_id && isEntityMatchSlug(s.group_id, subject.id)),
      );
    }

    const isCoachMode = activeRole === 'entrenador' || activeRole === 'empresa';

    return seasons.filter((s) => {
      // Las temporadas genéricas (sin atleta ni grupo) se muestran en todos los modos
      if (!s.athlete_id && !s.group_id) return true;

      const isMyPersonalSeason = Boolean(
        effectiveUserId && s.athlete_id && isEntityMatchSlug(s.athlete_id, effectiveUserId),
      );

      if (isCoachMode) {
        // En modo entrenador, ve TODAS las temporadas que gestiona,
        // MENOS su temporada personal
        return !isMyPersonalSeason;
      }

      // En modo deportista (o null), SOLO ve su temporada personal.
      return isMyPersonalSeason;
    });
  }, [seasons, subject, effectiveUserId, activeRole]);
}

export function useSeasonsHydrated(userId?: string | null): boolean {
  const hydrated = useSeasonStore((s) => s.hydrated);
  const ownerUserId = useSeasonStore((s) => s.ownerUserId);
  return hydrated && (userId === undefined || ownerUserId === userId);
}

export function useSeasonsError(userId?: string | null): string | null {
  const error = useSeasonStore((s) => s.error);
  const ownerUserId = useSeasonStore((s) => s.ownerUserId);
  return userId === undefined || ownerUserId === userId ? error : null;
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
      },
    [activeSeasonId, visibleActiveId, visibleSeasons],
  );
}

export function useSubjectActiveSeason(subject: Subject, userId?: string | null): SeasonRef {
  const activeSeasonId = useSeasonStore((s) => s.activeSeasonId);
  const subjectSeasons = useSubjectSeasons(subject, userId);

  return useMemo(() => {
    const active = subjectSeasons.find((s) => s.id === activeSeasonId);
    if (active) return active;
    return subjectSeasons[0] ?? { id: '', name: '' };
  }, [activeSeasonId, subjectSeasons]);
}

export function useHydrateSeasons(userId: string | null = null) {
  const query = useSeasonListQuery(userId);
  const setSeasons = useSeasonStore((s) => s.setSeasons);
  const setError = useSeasonStore((s) => s.setError);
  const clearSeasonSession = useSeasonStore((s) => s.clearSeasonSession);
  const ownerUserId = useSeasonStore((s) => s.ownerUserId);

  useEffect(() => {
    if (!userId) return;
    if (ownerUserId !== null && ownerUserId !== userId) {
      clearSeasonSession();
    }
    if (query.isError) {
      const errMsg = query.error instanceof Error ? query.error.message : 'Error desconocido';
      setError('No se pudieron cargar las temporadas. Inténtalo de nuevo más tarde.');
      fetch('/api/telemetry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          context: 'useHydrateSeasons: fetching seasons failed',
          error:
            query.error instanceof Error
              ? { message: query.error.message, stack: query.error.stack }
              : query.error,
          payload: { userId },
        }),
        keepalive: true,
      }).catch(() => {
        // Igual que en `programming-container`: es el envío del parte de un fallo que ya
        // está tratado. Si el parte no llega, no se puede hacer nada más con ello.
      });
      return;
    }
    if (!query.data) return;
    setSeasons(
      query.data.seasons.map((s) => ({
        id: s.id,
        name: s.name,
        sportId: s.sport_id ?? undefined,
        start_date: s.start_date ?? undefined,
        end_date: s.end_date,
        active_planning_id: s.active_planning_id,
        athlete_id: s.athlete_id,
        group_id: s.group_id,
        status: s.status,
      })),
      userId,
    );
  }, [
    clearSeasonSession,
    ownerUserId,
    query.data,
    query.isError,
    query.error,
    setSeasons,
    setError,
    userId,
  ]);

  return query;
}
