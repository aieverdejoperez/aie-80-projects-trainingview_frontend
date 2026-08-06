// Test de MOCKS — detalle de grupo (GET athletes/groups/{id}).
//
// Los miembros de un grupo NO salen de un fixture: los genera el handler a partir del
// propio grupo y del roster. Eso los deja fuera del alcance de un test de fixture, que es
// donde se cubre el resto de contratos de esta feature — y es justo donde más falta hace,
// porque cada campo nuevo del contrato hay que generarlo a mano y el que se olvide sólo
// se nota al abrir la pantalla.
//
// Se levanta el handler real y se llama a la función real del contrato, que parsea con
// Zod en modo strict: si falta un campo o sobra una clave, esto revienta aquí y no en
// producción con un "No se pudo cargar el grupo".
//
// El import es DINÁMICO y va después de fijar la env var porque tanto el handler como el
// cliente resuelven su URL base al cargar el módulo (`const API = getApiBaseUrl()`): con
// el import estático se quedarían con el `/api` relativo, que en Node no es una URL.

import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import athletesFx from './fixtures/athletes.json';

type AthletesContract = typeof import('../contracts/athletes.contract');

let server: ReturnType<typeof setupServer>;
let contract: AthletesContract;

beforeAll(async () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = 'http://localhost/api/v1';
  const { athletesHandlers } = await import('./athletes.handlers');
  contract = await import('../contracts/athletes.contract');
  server = setupServer(...athletesHandlers);
  server.listen({ onUnhandledRequest: 'error' });
});

afterEach(() => server.resetHandlers());
afterAll(() => {
  server.close();
  process.env.NEXT_PUBLIC_API_BASE_URL = undefined;
});

describe('mock detalle de grupo · GET athletes/groups/{id}', () => {
  it('responde un grupo que parsea contra el contrato strict', async () => {
    const group = await contract.getAthleteGroupDetail('grp-running-madrid');
    expect(group.id).toBe('grp-running-madrid');
    expect(group.members.length).toBeGreaterThan(0);
  });

  it('cada miembro trae la semana completa de siete días', async () => {
    const group = await contract.getAthleteGroupDetail('grp-running-madrid');
    for (const member of group.members) {
      expect(member.last7dVolume).toHaveLength(7);
      expect(member.plannedLoad).toBeGreaterThan(0);
    }
  });

  /**
   * La razón de ser de `athleteId`: los primeros miembros SON atletas tuyos, y sus cifras
   * tienen que ser las mismas que enseña el roster. Un grupo que dice que Lucía lleva 380
   * de carga mientras el roster dice 300 es peor que no decir nada.
   */
  it('los miembros que son atletas tuyos conservan sus cifras del roster', async () => {
    const group = await contract.getAthleteGroupDetail('grp-running-madrid');
    const propios = group.members.filter((m) => m.athleteId !== null);
    expect(propios.length).toBeGreaterThan(0);

    for (const member of propios) {
      const roster = athletesFx.athletes.find((a) => a.id === member.athleteId);
      expect(roster, `el miembro ${member.name} apunta a un atleta que no existe`).toBeDefined();
      expect(member.name).toBe(roster?.name);
      expect(member.weeklyLoad).toBe(roster?.weeklyLoad);
      expect(member.plannedLoad).toBe(roster?.plannedLoad);
      expect(member.sport).toBe(roster?.sport);
    }
  });

  it('devuelve 404 para un grupo que no existe', async () => {
    await expect(contract.getAthleteGroupDetail('grp-que-no-existe')).rejects.toThrow();
  });
});
