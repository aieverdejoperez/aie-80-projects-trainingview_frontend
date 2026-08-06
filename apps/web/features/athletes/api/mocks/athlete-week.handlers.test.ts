// Test de MOCKS — semana de un atleta (GET athletes/week).
//
// Este endpoint tenía contrato, handler y hook, pero NADIE lo registraba en la lista de
// mocks de la feature: la petición se escapaba al backend real y volvía 404 (el fallo
// fantasma de CLAUDE.md §3). El test cubre el empalme además del contenido — importa
// `mocks.ts`, que es lo que consume el registro real, y no el handler suelto.
//
// Import dinámico tras fijar la env var: handler y cliente resuelven su URL base al
// cargar el módulo.

import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

type WeekContract = typeof import('../contracts/athlete-week.contract');

let server: ReturnType<typeof setupServer>;
let contract: WeekContract;

beforeAll(async () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = 'http://localhost/api/v1';
  const { athletesHandlers } = await import('../../mocks');
  contract = await import('../contracts/athlete-week.contract');
  server = setupServer(...athletesHandlers);
  server.listen({ onUnhandledRequest: 'error' });
});

afterEach(() => server.resetHandlers());
afterAll(() => {
  server.close();
  process.env.NEXT_PUBLIC_API_BASE_URL = undefined;
});

describe('mock semana · GET athletes/week', () => {
  it('lo sirve la lista de mocks de la feature, no sólo su handler suelto', async () => {
    const week = await contract.getAthleteWeek({ subject: 'athlete', id: 'ath-ana-serrano' });
    expect(week.subjectId).toBe('ath-ana-serrano');
    expect(week.subjectKind).toBe('athlete');
  });

  it('devuelve siempre siete días, empezando en lunes', async () => {
    const week = await contract.getAthleteWeek({ subject: 'athlete', id: 'ath-marc-vidal' });
    expect(week.days).toHaveLength(7);
    // getUTCDay(): 1 = lunes. La rejilla de la semana tiene siete columnas fijas y la
    // primera es lunes; si el servidor empezara en domingo, todo saldría corrido un día.
    expect(new Date(week.weekStartUtc).getUTCDay()).toBe(1);
  });

  it('es determinista: el mismo atleta da siempre la misma semana', async () => {
    const a = await contract.getAthleteWeek({ subject: 'athlete', id: 'ath-lucia-gomez' });
    const b = await contract.getAthleteWeek({ subject: 'athlete', id: 'ath-lucia-gomez' });
    expect(a.days.map((d) => d.sessions.map((s) => s.id))).toEqual(
      b.days.map((d) => d.sessions.map((s) => s.id)),
    );
  });

  /** Los totales los calcula el servidor: la vista no suma (ver el contrato). */
  it('los totales cuadran con las sesiones que trae', async () => {
    const week = await contract.getAthleteWeek({ subject: 'athlete', id: 'ath-sara-ruiz' });
    const sesiones = week.days.reduce((acc, d) => acc + d.sessions.length, 0);
    const minutos = week.days.reduce(
      (acc, d) => acc + d.sessions.reduce((sum, s) => sum + s.durationMin, 0),
      0,
    );
    expect(week.totals.sessions).toBe(sesiones);
    expect(week.totals.minutes).toBe(minutos);
  });

  it('la ruta fija no se la come el comodín athletes/{id}', async () => {
    // Si `athletes/:athleteId` estuviera registrado antes, esta llamada devolvería el
    // detalle de un atleta llamado "week" —o un 404— en vez de la semana.
    const week = await contract.getAthleteWeek({ subject: 'group', id: 'grp-running-madrid' });
    expect(week.subjectKind).toBe('group');
  });
});
