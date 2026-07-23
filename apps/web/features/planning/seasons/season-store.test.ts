// Tests del store de TEMPORADAS (identidad) — F2, doctrina Temporada≠Planificación.
// Sin red ni React: se ejercita el store directamente (getState/setState).

import { beforeEach, describe, expect, it } from 'vitest';

import { DEFAULT_SEASON_ID, type SeasonRef, useSeasonStore } from './season-store';
import { usePlanningCreatorStore } from './store';

const SEASONS: SeasonRef[] = [
  { id: 'sample-1', name: 'Planning anual triatlón 2026', sport: 'triathlon' },
  { id: 'sample-2', name: 'Pretemporada running 2026', sport: 'running' },
  { id: 'sample-3', name: 'Bloque fuerza pretemporada', sport: 'strength' },
];

describe('season-store', () => {
  beforeEach(() => {
    useSeasonStore.persist?.clearStorage?.();
    usePlanningCreatorStore.persist?.clearStorage?.();
    useSeasonStore.setState({
      seasons: SEASONS,
      activeSeasonId: DEFAULT_SEASON_ID,
      hydrated: false,
    });
  });

  describe('setSeasons (hidratación desde el servidor)', () => {
    it('sustituye la lista, marca hydrated y conserva la activa si sigue existiendo', () => {
      useSeasonStore.getState().setSeasons(SEASONS);

      const s = useSeasonStore.getState();
      expect(s.hydrated).toBe(true);
      expect(s.seasons).toHaveLength(3);
      expect(s.activeSeasonId).toBe('sample-1');
    });

    it('reancla la activa a la primera si la anterior ya no está en la lista', () => {
      useSeasonStore.setState({ activeSeasonId: 'borrada-en-otra-sesion' });

      useSeasonStore.getState().setSeasons(SEASONS);

      expect(useSeasonStore.getState().activeSeasonId).toBe('sample-1');
    });

    it('con lista vacía elimina el id activo para impedir llamadas residuales', () => {
      useSeasonStore.getState().setSeasons([]);

      const s = useSeasonStore.getState();
      expect(s.seasons).toEqual([]);
      expect(s.activeSeasonId).toBe('');
      expect(s.hydrated).toBe(true);
    });
  });

  describe('aislamiento por usuario', () => {
    it('cambia de propietario y no conserva la temporada activa anterior', () => {
      useSeasonStore.getState().setSeasons([{ id: 'a-1', name: 'A', sport: 'running' }], 'user-a');
      useSeasonStore.getState().setSeasons([{ id: 'b-1', name: 'B', sport: 'cycling' }], 'user-b');

      const state = useSeasonStore.getState();
      expect(state.ownerUserId).toBe('user-b');
      expect(state.seasons.map((season) => season.id)).toEqual(['b-1']);
      expect(state.activeSeasonId).toBe('b-1');
    });

    it('limpia temporadas, activa y árbol local al cerrar sesión', () => {
      useSeasonStore.getState().setSeasons(SEASONS, 'user-a');
      useSeasonStore.getState().clearSeasonSession();

      expect(useSeasonStore.getState()).toMatchObject({
        seasons: [],
        activeSeasonId: '',
        ownerUserId: null,
        hydrated: false,
      });
    });
  });

  describe('setActiveSeason', () => {
    it('cambia la activa y arrastra el árbol del creator a la nueva temporada', () => {
      useSeasonStore.getState().setActiveSeason('sample-2');

      expect(useSeasonStore.getState().activeSeasonId).toBe('sample-2');
      // El creator siembra el árbol de la entrante con su identidad…
      const creator = usePlanningCreatorStore.getState();
      expect(creator.active.id).toBe('sample-2');
      expect(creator.active.name).toBe('Pretemporada running 2026');
      // …y preserva el árbol de la saliente bajo su id.
      expect(creator.planningsById['sample-1']).toBeDefined();
    });

    it('ignora un id que no está en la lista del servidor', () => {
      useSeasonStore.getState().setActiveSeason('no-existe');

      expect(useSeasonStore.getState().activeSeasonId).toBe(DEFAULT_SEASON_ID);
    });

    it('es no-op si ya es la activa', () => {
      const before = usePlanningCreatorStore.getState().active;

      useSeasonStore.getState().setActiveSeason(DEFAULT_SEASON_ID);

      expect(useSeasonStore.getState().activeSeasonId).toBe(DEFAULT_SEASON_ID);
      expect(usePlanningCreatorStore.getState().active).toBe(before);
    });
  });

  describe('upsertSeason', () => {
    it('añade una temporada nueva (alta: navegar a su slug antes del refetch)', () => {
      useSeasonStore.getState().upsertSeason({
        id: 'nueva',
        name: 'Temporada nueva',
        sport: 'cycling',
      });

      const s = useSeasonStore.getState();
      expect(s.seasons).toHaveLength(4);
      expect(s.seasons.find((x) => x.id === 'nueva')?.name).toBe('Temporada nueva');
    });

    it('actualiza una existente sin duplicarla', () => {
      useSeasonStore
        .getState()
        .upsertSeason({ id: 'sample-2', name: 'Renombrada', sport: 'running' });

      const s = useSeasonStore.getState();
      expect(s.seasons).toHaveLength(3);
      expect(s.seasons.find((x) => x.id === 'sample-2')?.name).toBe('Renombrada');
    });
  });

  describe('migración persist v1 → v2 (purga seeds era mock)', () => {
    // El paso vive dentro del safeMigrate del persist: se ejercita el `migrate`
    // real del store (mismo camino que la hidratación) llamándolo directamente.
    const migrate = (persisted: unknown) =>
      useSeasonStore.persist.getOptions().migrate?.(persisted, 1) as {
        seasons: SeasonRef[];
        activeSeasonId: string;
      };

    it('filtra las temporadas sample-* y re-ancla la activa al primer id restante', () => {
      const result = migrate({
        seasons: [
          { id: 'sample-1', name: 'Seed demo', sport: 'triathlon' },
          { id: 'srv-1', name: 'Real del servidor', sport: 'running' },
        ],
        activeSeasonId: 'sample-1',
      });

      expect(result.seasons.map((x) => x.id)).toEqual(['srv-1']);
      expect(result.activeSeasonId).toBe('srv-1');
    });

    it('conserva la activa si no era un seed', () => {
      const result = migrate({
        seasons: [
          { id: 'srv-1', name: 'A', sport: 'running' },
          { id: 'sample-2', name: 'Seed demo', sport: 'running' },
          { id: 'srv-2', name: 'B', sport: 'cycling' },
        ],
        activeSeasonId: 'srv-2',
      });

      expect(result.seasons.map((x) => x.id)).toEqual(['srv-1', 'srv-2']);
      expect(result.activeSeasonId).toBe('srv-2');
    });

    it('deja lista vacía y activa "" si todo lo persistido eran seeds', () => {
      const result = migrate({
        seasons: [
          { id: 'sample-1', name: 'Seed demo', sport: 'triathlon' },
          { id: 'sample-2', name: 'Seed demo 2', sport: 'running' },
        ],
        activeSeasonId: 'sample-1',
      });

      expect(result.seasons).toEqual([]);
      expect(result.activeSeasonId).toBe('');
    });
  });

  describe('renameSeason', () => {
    it('renombra solo la temporada indicada', () => {
      useSeasonStore.getState().renameSeason('sample-3', 'Fuerza invierno');

      const s = useSeasonStore.getState();
      expect(s.seasons.find((x) => x.id === 'sample-3')?.name).toBe('Fuerza invierno');
      expect(s.seasons.find((x) => x.id === 'sample-1')?.name).toBe('Planning anual triatlón 2026');
    });
  });
});
