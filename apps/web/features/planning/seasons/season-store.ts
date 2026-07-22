"use client";

// Store de TEMPORADAS (identidad) — doctrina Temporada≠Planificación (F2).
//
// Separa lo que antes mezclaba `usePlanningCreatorStore`:
//   · IDENTIDAD de temporada (lista + activa) → ESTE store, alimentado por el
//     SERVIDOR (`useSeasonListQuery` → MSW hoy, BD cuando Pedro implemente
//     season/list). Es lo que vertebra las URLs `/season/<seasonSlug>/…`.
//   · ÁRBOL de periodización editable → sigue en `usePlanningCreatorStore`
//     (localStorage), indexado por id de temporada.
//
// La lista persiste como CACHÉ para que el layout pueda resolver un slug en el
// primer render (antes de que responda la query) sin rebotar a la activa; el
// servidor la sustituye en cuanto llega (`hydrated`). NO se lee localStorage de
// forma síncrona en el init: rompería la hidratación de React (SSR ≠ cliente).

import { useEffect } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";

import type { Sport } from "./api/contracts/_shared";
import { useSeasonListQuery } from "./api/queries";
import { usePlanningCreatorStore } from "./store";

/** Identidad mínima de una temporada (lo que necesitan nav, slug y selector). */
export interface SeasonRef {
	id: string;
	name: string;
	sport: Sport;
	/** Planificación activa de la temporada (la que muestra el board). */
	active_planning_id?: string;
}

const STORAGE_KEY = "tv:season:v1";

/** Temporada activa por defecto (coincide con el primer seed del mock). */
export const DEFAULT_SEASON_ID = "sample-1";

// Seed determinista: el mismo par que servía el creator antes de F2, para que el
// primer render (pre-query) sea idéntico en SSR y cliente. El servidor lo pisa.
const INITIAL_SEASONS: SeasonRef[] = [
	{ id: "sample-1", name: "Planning anual triatlón 2026", sport: "triathlon" },
	{ id: "sample-2", name: "Pretemporada running 2026", sport: "running" },
];

export interface SeasonStoreState {
	/** Temporadas del usuario (caché del servidor). */
	seasons: SeasonRef[];
	/** Id de la temporada activa — la que vertebra las rutas con `seasonSlug`. */
	activeSeasonId: string;
	/** true una vez el servidor ha respondido al menos una vez. */
	hydrated: boolean;
	ownerUserId: string | null;
	/** Sustituye la lista con la del servidor; reancla la activa si desapareció. */
	setSeasons: (seasons: SeasonRef[], ownerUserId?: string | null) => void;
	/** Limpia identidad y árboles locales al cambiar o cerrar sesión. */
	clearSeasonSession: () => void;
	/** Cambia la temporada activa y arrastra el árbol del creator a la nueva. */
	setActiveSeason: (seasonId: string) => void;
	/**
	 * Inserta/actualiza una temporada en la caché sin esperar al refetch. La usa
	 * el alta: permite activar y navegar a la recién creada de inmediato (si no,
	 * su slug no resolvería y el layout rebotaría a la activa anterior).
	 */
	upsertSeason: (season: SeasonRef) => void;
	/** Renombra la temporada (la lista es caché: el backend es la fuente real). */
	renameSeason: (seasonId: string, name: string) => void;
}

export const useSeasonStore = create<SeasonStoreState>()(
	persist(
		(set) => ({
			seasons: INITIAL_SEASONS,
			activeSeasonId: DEFAULT_SEASON_ID,
			hydrated: false,
			ownerUserId: null,

			setSeasons: (seasons, ownerUserId = null) =>
				set((s) => ({
					seasons,
					hydrated: true,
					ownerUserId,
					// Si la activa ya no existe (borrada en otra sesión), cae a la primera.
					// Con lista vacía se elimina el id para impedir llamadas residuales.
					activeSeasonId: seasons.some((x) => x.id === s.activeSeasonId)
						? s.activeSeasonId
						: (seasons[0]?.id ?? ""),
				})),

			clearSeasonSession: () => {
				usePlanningCreatorStore.getState().reset();
				if (typeof window !== "undefined")
					window.localStorage.removeItem(STORAGE_KEY);
				set({
					seasons: [],
					activeSeasonId: "",
					hydrated: false,
					ownerUserId: null,
				});
			},

			setActiveSeason: (seasonId) =>
				set((s) => {
					if (seasonId === s.activeSeasonId) return {};
					const ref = s.seasons.find((x) => x.id === seasonId);
					if (!ref) return {};
					// El árbol editable vive en el creator: al cambiar de temporada se
					// preserva el saliente y se recupera (o siembra) el entrante.
					usePlanningCreatorStore.getState().setActivePlanning(ref);
					return { activeSeasonId: seasonId };
				}),

			upsertSeason: (season) =>
				set((s) => ({
					seasons: s.seasons.some((x) => x.id === season.id)
						? s.seasons.map((x) =>
								x.id === season.id ? { ...x, ...season } : x,
							)
						: [...s.seasons, season],
				})),

			renameSeason: (seasonId, name) =>
				set((s) => ({
					seasons: s.seasons.map((x) =>
						x.id === seasonId ? { ...x, name } : x,
					),
				})),
		}),
		{
			name: STORAGE_KEY,
			version: 1,
			// `hydrated` NO se persiste: cada sesión debe esperar al servidor antes de
			// dar la lista por definitiva (el layout lo usa para no redirigir a ciegas).
			merge: (persistedState, currentState) => {
				const cached = persistedState as Partial<SeasonStoreState>;
				// La versión anterior podía persistir un store vacío mientras auth/me
				// estaba pendiente. No dejamos que ese estado transitorio borre el seed.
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

/**
 * Temporada activa completa. Si la lista aún no la contiene (caché fría o lista
 * vacía) devuelve una referencia mínima con el id activo, suficiente para
 * construir el slug (`buildSeasonSlug` tolera nombre vacío → solo sufijo).
 */
export function useActiveSeason(userId?: string | null): SeasonRef {
	const activeSeasonId = useSeasonStore((s) => s.activeSeasonId);
	const seasons = useSeasonStore((s) => s.seasons);
	const ownerUserId = useSeasonStore((s) => s.ownerUserId);
	// ownerUserId=null significa que todavía no llegó season/list; no es una
	// sesión ajena. Mantener el caché evita que los redirects legacy pierdan el slug.
	const belongsToAnotherUser =
		userId !== undefined && ownerUserId !== null && ownerUserId !== userId;
	const visibleSeasons = belongsToAnotherUser ? [] : seasons;
	const visibleActiveId = belongsToAnotherUser ? '' : activeSeasonId;
	return (
		visibleSeasons.find((s) => s.id === activeSeasonId) ?? {
			id: visibleActiveId,
			name: '',
			sport: 'running',
		}
	);
}

/**
 * Alimenta el store con la lista REAL del servidor (MSW hoy, BD cuando exista
 * `GET season/list`). Se llama una vez desde el top-nav, presente en toda el
 * área autenticada; TanStack deduplica por queryKey, así que no añade fetches.
 * Devuelve la query para que el consumidor pueda leer isSuccess/data.
 */
export function useHydrateSeasons(userId: string | null = null) {
	const query = useSeasonListQuery(userId);
	const setSeasons = useSeasonStore((s) => s.setSeasons);
	const clearSeasonSession = useSeasonStore((s) => s.clearSeasonSession);
	const ownerUserId = useSeasonStore((s) => s.ownerUserId);

	useEffect(() => {
		// userId es null mientras auth/me aún se resuelve en la navegación.
		// No se borra la temporada activa en ese intervalo: el commit F2 la
		// eliminaba antes de que llegara season/list y el redirect legacy quedaba bloqueado.
		if (!userId) return;

		// Solo limpiamos datos que sabemos que pertenecen a otra sesión, nunca el
		// seed/caché sin propietario con el que se construye el primer redirect.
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
