// Test de MOCKS + CONTRATO — calendario con SUJETO (atleta / grupo).
//
// El fallo que cubre: seleccionar un grupo en el carril devolvía `[]` y la pantalla no
// podía distinguir "este grupo no tiene nada planificado" de "esto está roto". Ahora los
// eventos salen del modelo de ámbito real, así que aquí se fija que:
//   · el calendario de un atleta trae SUS sesiones y las de sus grupos;
//   · el de un grupo trae lo que ese grupo entrena, y no una lista vacía;
//   · lo que un atleta ha excluido no aparece en su rejilla pero sí en la de sus
//     compañeros;
//   · todo lo que sale PARSEA contra el contrato — los GUID sintéticos incluidos, que es
//     donde un descuido de formato deja la pantalla en blanco.

import { setupServer } from 'msw/node';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const server = setupServer();
const API = 'http://localhost/api/v1';

type CalendarContract = typeof import('../contracts/calendar-view.contract');
type SessionsStore = typeof import('../../../sessions/api/mocks/_sessions-store');
let contract: CalendarContract;
let store: SessionsStore;

beforeAll(async () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = API;
  const { calendarHandlers } = await import('./calendar.handlers');
  contract = await import('../contracts/calendar-view.contract');
  store = await import('../../../sessions/api/mocks/_sessions-store');
  server.use(...calendarHandlers);
  server.listen({ onUnhandledRequest: 'error' });
});

afterAll(() => {
  server.close();
  process.env.NEXT_PUBLIC_API_BASE_URL = undefined;
});

/** Rango que cubre la semana sembrada de punta a punta. */
function weekRange() {
  return {
    fromUtc: `${store.weekDate(0)}T00:00:00Z`,
    toUtc: `${store.weekDate(6)}T23:59:59Z`,
  };
}

/**
 * Pide el calendario POR SUJETO, que es como lo pide la pantalla
 * (`lib/coaching/subject.ts` → `toCalendarSearchParams`). Se usa el camino real y no un
 * fetch a pelo para que el test también cubra la traducción sujeto → query.
 */
async function calendarFor(subject: { kind: 'athlete' | 'group'; id: string }) {
  const events = await contract.getCalendarView({ ...weekRange(), subject });
  // El contrato es strict y exige GUID: si la proyección sesión→evento se descuadra,
  // falla aquí y no con la rejilla vacía y ningún error visible.
  expect(() => contract.CalendarViewResponseSchema.parse(events)).not.toThrow();
  return events;
}

const athlete = (id: string) => ({ kind: 'athlete' as const, id });
const group = (id: string) => ({ kind: 'group' as const, id });

const titles = (events: Awaited<ReturnType<typeof calendarFor>>) =>
  events.map((event) => event.title);

describe('GET activities/calendar · sujeto ATLETA', () => {
  it('trae sus sesiones personales Y las de sus grupos', async () => {
    const events = await calendarFor(athlete('ath-marc-vidal'));

    expect(titles(events)).toContain('Técnica 2000m'); // suya
    expect(titles(events)).toContain('Natación · técnica + 8×100 Z3'); // del grupo
  });

  it('todos los eventos caen dentro del rango pedido', async () => {
    const { fromUtc, toUtc } = weekRange();
    const events = await calendarFor(athlete('ath-marc-vidal'));

    for (const event of events) {
      const instant = Date.parse(event.startAtUtc ?? `${event.date}T00:00:00Z`);
      expect(instant).toBeGreaterThanOrEqual(Date.parse(fromUtc));
      expect(instant).toBeLessThanOrEqual(Date.parse(toUtc));
    }
  });

  it('lo que un atleta excluyó no está en su rejilla…', async () => {
    const events = await calendarFor(athlete('ath-javier-martinez'));
    expect(titles(events)).not.toContain("Brick · bici 60' + carrera 20'");
  });

  it('…y sí en la de sus compañeros de grupo', async () => {
    const events = await calendarFor(athlete('ath-marc-vidal'));
    expect(titles(events)).toContain("Brick · bici 60' + carrera 20'");
  });

  it('el mismo atleta da SIEMPRE los mismos identificadores de evento', async () => {
    const first = await calendarFor(athlete('ath-sara-ruiz'));
    const second = await calendarFor(athlete('ath-sara-ruiz'));
    // Sin identidad estable, arrastrar una sesión movería "otra" en la siguiente carga.
    expect(second.map((e) => e.eventId)).toEqual(first.map((e) => e.eventId));
  });

  it('dos atletas distintos no comparten identificadores de evento', async () => {
    const marc = await calendarFor(athlete('ath-marc-vidal'));
    const ana = await calendarFor(athlete('ath-ana-serrano'));
    const compartidos = marc.filter((event) => ana.some((o) => o.eventId === event.eventId));
    expect(compartidos).toEqual([]);
  });
});

describe('GET activities/calendar · sujeto GRUPO', () => {
  it('devuelve el calendario del grupo, no una lista vacía', async () => {
    const events = await calendarFor(group('grp-triatlon-elite'));

    expect(events.length).toBeGreaterThan(0);
    expect(titles(events)).toEqual(
      expect.arrayContaining(['Natación · técnica + 8×100 Z3', "Brick · bici 60' + carrera 20'"]),
    );
  });

  it('no mezcla lo personal de los miembros', async () => {
    const events = await calendarFor(group('grp-triatlon-elite'));
    expect(titles(events)).not.toContain('Técnica 2000m');
  });

  it('un grupo que no existe da lista vacía, no un error', async () => {
    expect(await calendarFor(group('grp-fantasma'))).toEqual([]);
  });
});
