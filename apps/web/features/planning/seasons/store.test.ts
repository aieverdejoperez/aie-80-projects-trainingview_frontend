// Tests unitarios — setMicroZoneTime (edición por zonas de la hoja Volumen/Tiempo).
// Zonas: 1 = sesiones 'low' · 2 = 'moderate' · 3 = 'high'+'maximal'.
// Cubre: escalado proporcional con corrección de drift de redondeo, creación de
// sesión cuando la zona no tiene ninguna, minutes=0 (no borra sesiones) y el cap
// de 600 min/sesión del contrato (con sesiones extra si todas tocan el cap).

import { beforeEach, describe, expect, it } from 'vitest';
import type {
  Day,
  MicrocycleCreator,
  PlanningCreator,
  Session,
} from './api/contracts/planning-creator.contract';
import { usePlanningCreatorStore } from './store';

let idCounter = 0;
const tid = (p: string) => `${p}_test_${idCounter++}`;

function makeSession(duration_min: number, intensity: Session['intensity']): Session {
  return {
    id: tid('sess'),
    name: 'Sesión',
    type: 'endurance',
    duration_min,
    intensity,
    description: '',
  };
}

function makeDay(date: string, sessions: Session[]): Day {
  return { id: tid('day'), date, name: '', notes: '', sessions };
}

function makePlanning(days: Day[]): { planning: PlanningCreator; microId: string } {
  const micro: MicrocycleCreator = {
    id: tid('micro'),
    name: 'Microciclo 1',
    focus: 'volume',
    notes: '',
    start_date: '2026-01-01',
    end_date: '2026-01-07',
    days,
  };
  const planning: PlanningCreator = {
    id: tid('plan'),
    name: 'Planning test',
    sport: 'triathlon',
    start_date: '2026-01-01',
    end_date: '2026-12-31',
    macrocycles: [
      {
        id: tid('macro'),
        name: 'Macrociclo 1',
        start_date: '2026-01-01',
        end_date: '2026-01-07',
        objectives: [],
        mesocycles: [
          {
            id: tid('meso'),
            name: 'Mesociclo 1',
            type: 'preparation_general',
            start_date: '2026-01-01',
            end_date: '2026-01-07',
            objectives: [],
            microcycles: [micro],
          },
        ],
      },
    ],
  };
  return { planning, microId: micro.id };
}

function getMicro() {
  return usePlanningCreatorStore.getState().active.macrocycles[0]!.mesocycles[0]!.microcycles[0]!;
}

function zoneSessions(intensities: ReadonlyArray<Session['intensity']>): Session[] {
  return getMicro()
    .days.flatMap((d) => d.sessions)
    .filter((s) => intensities.includes(s.intensity));
}

describe('setMicroZoneTime', () => {
  beforeEach(() => {
    usePlanningCreatorStore.persist?.clearStorage?.();
  });

  it('escala proporcionalmente las sesiones de la zona y cuadra la suma exacta (drift de redondeo)', () => {
    // Z2 = 'moderate': [50, 25, 26] (suma 101) → objetivo 100. El redondeo
    // proporcional puro daría 50+25+26=101; el drift se corrige en la última.
    const { planning, microId } = makePlanning([
      makeDay('2026-01-01', [makeSession(50, 'moderate'), makeSession(120, 'low')]),
      makeDay('2026-01-02', [makeSession(25, 'moderate')]),
      makeDay('2026-01-03', [makeSession(26, 'moderate')]),
    ]);
    usePlanningCreatorStore.setState({ active: planning });

    usePlanningCreatorStore.getState().setMicroZoneTime(microId, 2, 100);

    const z2 = zoneSessions(['moderate']);
    expect(z2).toHaveLength(3);
    expect(z2.reduce((a, s) => a + s.duration_min, 0)).toBe(100);
    // Proporcional (±1 por redondeo): 50→~50, 25→~25, 26→~26 con drift en la última.
    expect(z2[0]!.duration_min).toBe(50);
    expect(z2[1]!.duration_min).toBe(25);
    expect(z2[2]!.duration_min).toBe(25);
    // Las sesiones de otras zonas no se tocan.
    expect(zoneSessions(['low'])[0]!.duration_min).toBe(120);
  });

  it('crea una sesión nueva en el primer día si la zona no tiene sesiones', () => {
    const { planning, microId } = makePlanning([
      makeDay('2026-01-01', [makeSession(60, 'moderate')]),
      makeDay('2026-01-02', []),
    ]);
    usePlanningCreatorStore.setState({ active: planning });

    usePlanningCreatorStore.getState().setMicroZoneTime(microId, 1, 90);

    const micro = getMicro();
    const created = micro.days[0]!.sessions.filter((s) => s.intensity === 'low');
    expect(created).toHaveLength(1);
    expect(created[0]!.duration_min).toBe(90);
    // El resto de días y sesiones quedan intactos.
    expect(micro.days[1]!.sessions).toHaveLength(0);
    expect(micro.days[0]!.sessions.filter((s) => s.intensity === 'moderate')).toHaveLength(1);
  });

  it('minutes = 0 pone a 0 las duraciones de la zona sin borrar sesiones', () => {
    const { planning, microId } = makePlanning([
      makeDay('2026-01-01', [makeSession(300, 'high'), makeSession(30, 'maximal')]),
    ]);
    usePlanningCreatorStore.setState({ active: planning });

    usePlanningCreatorStore.getState().setMicroZoneTime(microId, 3, 0);

    const z3 = zoneSessions(['high', 'maximal']);
    expect(z3).toHaveLength(2);
    expect(z3.every((s) => s.duration_min === 0)).toBe(true);
  });

  it('respeta el cap de 600 min/sesión creando sesiones extra si todas tocan el cap', () => {
    const { planning, microId } = makePlanning([makeDay('2026-01-01', [makeSession(300, 'high')])]);
    usePlanningCreatorStore.setState({ active: planning });

    usePlanningCreatorStore.getState().setMicroZoneTime(microId, 3, 1300);

    const z3 = zoneSessions(['high', 'maximal']);
    expect(z3.reduce((a, s) => a + s.duration_min, 0)).toBe(1300);
    expect(z3.every((s) => s.duration_min <= 600)).toBe(true);
    expect(z3.length).toBeGreaterThan(1);
  });

  it('no hace nada si el micro no tiene días y la zona no tiene sesiones', () => {
    const { planning, microId } = makePlanning([]);
    usePlanningCreatorStore.setState({ active: planning });

    usePlanningCreatorStore.getState().setMicroZoneTime(microId, 1, 120);

    expect(getMicro().days).toHaveLength(0);
  });
});

describe('setActivePlanning', () => {
  function setup() {
    const { planning } = makePlanning([
      makeDay('2026-01-01', [makeSession(90, 'moderate'), makeSession(45, 'low')]),
    ]);
    // F2: la identidad de temporada ya no vive en este store — `setActivePlanning`
    // recibe la SeasonRef completa (viene de season-store) y siembra si no hay árbol.
    const other = { id: tid('plan'), name: 'Pretemporada running', sport: 'running' as const };
    const current = { id: planning.id, name: planning.name, sport: planning.sport };
    usePlanningCreatorStore.setState({
      active: planning,
      planningsById: {},
    });
    return { planning, other, current };
  }

  function sessionMinutes(p: { macrocycles: PlanningCreator['macrocycles'] }): number {
    return p.macrocycles
      .flatMap((m) => m.mesocycles)
      .flatMap((m) => m.microcycles)
      .flatMap((m) => m.days)
      .flatMap((d) => d.sessions)
      .reduce((a, s) => a + s.duration_min, 0);
  }

  it('cambia el activo creando un seed si el planning nunca se abrió, y preserva el árbol saliente', () => {
    const { planning, other } = setup();

    usePlanningCreatorStore.getState().setActivePlanning(other);

    const s = usePlanningCreatorStore.getState();
    // El nuevo activo es un seed con la identidad de la SeasonRef recibida.
    expect(s.active.id).toBe(other.id);
    expect(s.active.name).toBe('Pretemporada running');
    expect(s.active.sport).toBe('running');
    expect(s.active.macrocycles).toHaveLength(0);
    // El árbol del anterior queda guardado íntegro bajo su id.
    expect(s.planningsById[planning.id]).toBeDefined();
    expect(sessionMinutes(s.planningsById[planning.id]!)).toBe(135);
    // La selección macro/meso/micro se limpia (pertenecía al árbol saliente).
    expect(s.selectedMacroId).toBeNull();
  });

  it('al volver al planning anterior restaura su árbol y guarda el saliente', () => {
    const { planning, other, current } = setup();
    const macroId = planning.macrocycles[0]!.id;

    usePlanningCreatorStore.getState().setActivePlanning(other);
    usePlanningCreatorStore.getState().setActivePlanning(current);

    const s = usePlanningCreatorStore.getState();
    expect(s.active.id).toBe(planning.id);
    expect(s.active.macrocycles[0]!.id).toBe(macroId);
    expect(sessionMinutes(s.active)).toBe(135);
    // Ahora el guardado es el otro (y el restaurado ya no está duplicado en el mapa).
    expect(s.planningsById[other.id]).toBeDefined();
    expect(s.planningsById[planning.id]).toBeUndefined();
  });

  it('no hace nada si la temporada ya es la activa', () => {
    const { current } = setup();
    const before = usePlanningCreatorStore.getState().active;

    usePlanningCreatorStore.getState().setActivePlanning(current);

    expect(usePlanningCreatorStore.getState().active).toBe(before);
    expect(usePlanningCreatorStore.getState().planningsById).toEqual({});
  });

  // La identidad la manda la TEMPORADA: un árbol guardado con nombre stale
  // (rename en otro dispositivo) se re-ancla al nombre/deporte del servidor.
  it('re-ancla nombre y deporte del árbol guardado a los de la temporada', () => {
    const { planning, other, current } = setup();
    // Guardamos el árbol de `other` con identidad vieja y volvemos a él con la
    // identidad nueva que llega del servidor.
    usePlanningCreatorStore.getState().setActivePlanning(other);
    usePlanningCreatorStore.getState().setActivePlanning(current);
    usePlanningCreatorStore
      .getState()
      .setActivePlanning({ ...other, name: 'Maratón otoño 2026', sport: 'trail' });

    const s = usePlanningCreatorStore.getState();
    expect(s.active.id).toBe(other.id);
    expect(s.active.name).toBe('Maratón otoño 2026');
    expect(s.active.sport).toBe('trail');
    // El árbol de la saliente sigue intacto (solo cambió la identidad de la entrante).
    expect(s.planningsById[planning.id]).toBeDefined();
  });

  // F2: una temporada del SERVIDOR puede no tener árbol local todavía (nunca se
  // abrió en este dispositivo). El creator la siembra en vez de ignorarla — la
  // validación de "existe" la hace season-store contra la lista del backend.
  it('siembra un árbol para una temporada sin árbol local', () => {
    setup();
    const fromServer = { id: 'sample-3', name: 'Bloque fuerza', sport: 'strength' as const };

    usePlanningCreatorStore.getState().setActivePlanning(fromServer);

    const s = usePlanningCreatorStore.getState();
    expect(s.active.id).toBe('sample-3');
    expect(s.active.name).toBe('Bloque fuerza');
    expect(s.active.macrocycles).toHaveLength(0);
  });
});

describe('server synchronization', () => {
  it('hidrata el árbol confirmado y conserva los ids asignados por el servidor al insertar ciclos', () => {
    const { planning } = makePlanning([]);
    const serverPlanning = {
      ...planning,
      id: '11111111-1111-1111-1111-111111111111',
      macrocycles: [],
    };
    usePlanningCreatorStore.setState({
      selectedMacroId: 'stale-macro',
      selectedMesoId: 'stale-meso',
      selectedMicroId: 'stale-micro',
    });

    usePlanningCreatorStore.getState().hydratePlanning(serverPlanning);
    usePlanningCreatorStore.getState().addMacrocycle({
      id: '22222222-2222-2222-2222-222222222222',
      name: 'Macrociclo servidor',
      start_date: '2026-01-01',
      end_date: '2026-03-25',
      objectives: [],
      mesocycles: [],
    });

    const state = usePlanningCreatorStore.getState();
    expect(state.active.id).toBe(serverPlanning.id);
    expect(state.active.macrocycles[0]?.id).toBe('22222222-2222-2222-2222-222222222222');
    expect(state.selectedMacroId).toBeNull();
    expect(state.selectedMesoId).toBeNull();
    expect(state.selectedMicroId).toBeNull();
  });
});
