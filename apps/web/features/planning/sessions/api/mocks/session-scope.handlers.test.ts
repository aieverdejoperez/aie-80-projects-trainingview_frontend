// Test de MOCKS + CONTRATO — ÁMBITO de sesiones (personal vs grupo).
//
// El mock no devuelve JSON fijo: implementa la SEMÁNTICA que el backend tendrá que
// implementar. Este archivo es la forma de decir "esto es lo que significa cumplir el
// modelo de ámbito", y sirve igual de bien para validar el backend real el día que
// exista: son las mismas aserciones contra los mismos endpoints.
//
// Lo que se fija aquí:
//  · el listado por atleta RESUELVE (personales + grupos − sobrescritas − excluidas);
//  · el listado por grupo devuelve lo que ese grupo entrena, y no una lista vacía;
//  · PATCH en ámbito atleta sobre una sesión de grupo responde 201 y CREA una
//    sobrescritura — a los demás miembros no les cambia nada;
//  · DELETE en ámbito atleta sobre una de grupo responde 201 y crea una EXCLUSIÓN — la
//    sesión sigue viva para el resto;
//  · editar en ámbito grupo sí le cambia a todos, y quien tenía sobrescritura la
//    conserva y queda marcado como DIVERGENTE.
//
// Patrón: server msw/node por archivo + imports dinámicos tras fijar la base URL (los
// handlers y apiClient la resuelven al cargar el módulo). Igual que
// features/messaging/api/mocks/messaging.handlers.test.ts.

import { setupServer } from 'msw/node';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const server = setupServer();
const API = 'http://localhost/api/v1';

type SessionsContract = typeof import('../contracts/sessions.contract');
let contract: SessionsContract;

beforeAll(async () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = API;
  const { sessionsHandlers } = await import('./sessions.handlers');
  contract = await import('../contracts/sessions.contract');
  server.use(...sessionsHandlers);
  server.listen({ onUnhandledRequest: 'error' });
});

afterAll(() => {
  server.close();
  process.env.NEXT_PUBLIC_API_BASE_URL = undefined;
});

interface Row {
  id: string;
  scope: { kind: string; athleteId?: string; groupId?: string };
  origin: { kind: string; groupId?: string; groupName?: string };
  overrideOf: string | null;
  divergedFromGroup: boolean;
  title?: string;
  date: string;
}

async function listBy(query: string): Promise<Row[]> {
  const response = await fetch(`${API}/training-sessions?${query}`);
  expect(response.status).toBe(200);
  const body = await response.json();
  // Cada listado se valida contra el contrato: si el mock deja de cumplirlo, falla aquí
  // y no tres pantallas más allá.
  expect(() => contract.ListSessionsResponseSchema.parse(body)).not.toThrow();
  return body as Row[];
}

const ids = (rows: Row[]) => rows.map((row) => row.id);

// Atletas y grupos sembrados (fixtures/training-groups.json).
const MARC = 'ath-marc-vidal'; // Triatlón Élite
const ANA = 'ath-ana-serrano'; // Triatlón Élite + Natación Máster, con sobrescritura
const JAVIER = 'ath-javier-martinez'; // Triatlón Élite + BTT, con exclusión
const SARA = 'ath-sara-ruiz'; // Natación Máster
const DIEGO = 'ath-diego-torres'; // Trail Pirineos

describe('GET training-sessions?athleteId= · calendario RESUELTO', () => {
  it('mezcla lo personal con lo del grupo, y cada fila dice de dónde sale', async () => {
    const rows = await listBy(`athleteId=${MARC}`);

    expect(ids(rows)).toContain('pses-marc-1'); // suya
    expect(ids(rows)).toContain('gses-tri-lun'); // heredada del grupo

    const personal = rows.find((row) => row.id === 'pses-marc-1');
    expect(personal?.origin).toEqual({ kind: 'personal' });
    expect(personal?.scope).toEqual({ kind: 'athlete', athleteId: MARC });

    const heredada = rows.find((row) => row.id === 'gses-tri-lun');
    expect(heredada?.origin).toEqual({
      kind: 'group',
      groupId: 'grp-triatlon-elite',
      groupName: 'Triatlón Élite',
    });
    // El ámbito propio sigue siendo el grupo: editarla ahí les cambia a todos.
    expect(heredada?.scope).toEqual({
      kind: 'group',
      groupId: 'grp-triatlon-elite',
    });
  });

  it('no cuela sesiones de grupos ajenos', async () => {
    const rows = await listBy(`athleteId=${DIEGO}`);
    expect(ids(rows)).toContain('gses-trail-dom');
    expect(ids(rows)).not.toContain('gses-tri-lun');
  });

  it('un atleta de DOS grupos recibe lo de los dos', async () => {
    const rows = await listBy(`athleteId=${ANA}`);
    expect(ids(rows)).toContain('gses-tri-lun'); // Triatlón Élite
    expect(ids(rows)).toContain('gses-nat-mar'); // Natación Máster
  });

  it('ordena por fecha y hora ascendentes', async () => {
    const rows = await listBy(`athleteId=${ANA}`);
    const keys = rows.map((row) => row.date);
    expect(keys).toEqual([...keys].sort());
  });

  it('devuelve lista vacía —no un error— para un atleta sin nada', async () => {
    expect(await listBy('athleteId=ath-que-no-existe')).toEqual([]);
  });
});

describe('caso DIVERGENTE ya sembrado', () => {
  it('Ana ve SU versión del miércoles, no la del grupo, y marcada como divergente', async () => {
    const rows = await listBy(`athleteId=${ANA}`);

    const suya = rows.find((row) => row.overrideOf === 'gses-tri-mie');
    expect(suya).toBeDefined();
    expect(suya?.scope).toEqual({ kind: 'athlete', athleteId: ANA });
    // Sigue diciendo de dónde viene, con el nombre del grupo: es lo que permite explicar
    // "esto era del grupo y lo tienes cambiado".
    expect(suya?.origin).toEqual({
      kind: 'group',
      groupId: 'grp-triatlon-elite',
      groupName: 'Triatlón Élite',
    });
    // El entrenador editó la del grupo DESPUÉS: Ana se ha quedado con una versión vieja.
    expect(suya?.divergedFromGroup).toBe(true);

    // Y la del grupo NO le sale por duplicado.
    expect(ids(rows)).not.toContain('gses-tri-mie');
  });

  it('a los demás miembros la sobrescritura de Ana no les afecta', async () => {
    const rows = await listBy(`athleteId=${MARC}`);
    expect(ids(rows)).toContain('gses-tri-mie');
    expect(rows.find((row) => row.id === 'gses-tri-mie')?.divergedFromGroup).toBe(false);
  });
});

describe('caso EXCLUIDO ya sembrado', () => {
  it('Javier no ve el brick del sábado…', async () => {
    expect(ids(await listBy(`athleteId=${JAVIER}`))).not.toContain('gses-tri-sab');
  });

  it('…pero sigue vivo para el resto del grupo', async () => {
    expect(ids(await listBy(`athleteId=${MARC}`))).toContain('gses-tri-sab');
  });
});

describe('GET training-sessions?groupId= · lo que el grupo entrena', () => {
  it('devuelve las sesiones del grupo, no una lista vacía', async () => {
    const rows = await listBy('groupId=grp-triatlon-elite');

    expect(ids(rows)).toEqual(['gses-tri-lun', 'gses-tri-mie', 'gses-tri-sab']);
    for (const row of rows) {
      expect(row.scope).toEqual({
        kind: 'group',
        groupId: 'grp-triatlon-elite',
      });
      expect(row.origin).toEqual({
        kind: 'group',
        groupId: 'grp-triatlon-elite',
        groupName: 'Triatlón Élite',
      });
      // En ámbito grupo no hay sobrescritura ni divergencia posibles: son de nadie
      // en particular.
      expect(row.overrideOf).toBeNull();
      expect(row.divergedFromGroup).toBe(false);
    }
  });

  it('NO mezcla lo personal de los miembros', async () => {
    expect(ids(await listBy('groupId=grp-triatlon-elite'))).not.toContain('pses-marc-1');
  });

  it('un grupo SIN miembros sigue teniendo su calendario', async () => {
    expect(ids(await listBy('groupId=grp-fuerza'))).toEqual(['gses-fue-lun', 'gses-fue-jue']);
  });

  it('404 group_not_found con un grupo que no existe', async () => {
    const response = await fetch(`${API}/training-sessions?groupId=grp-fantasma`);
    expect(response.status).toBe(404);
    expect((await response.json()).errorCode).toBe('group_not_found');
  });
});

describe('PATCH en ámbito ATLETA sobre una sesión de GRUPO → SOBRESCRITURA', () => {
  it('responde 201 con un recurso NUEVO, no 200 con el de siempre', async () => {
    const response = await fetch(`${API}/training-sessions/gses-nat-mar`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        time: '06:30',
        title: 'Máster · adaptado a Sara',
        scope: { kind: 'athlete', athleteId: SARA },
      }),
    });

    expect(response.status).toBe(201);
    const created = await response.json();
    expect(created.id).not.toBe('gses-nat-mar');
    expect(created.overrideOf).toBe('gses-nat-mar');
    expect(created.scope).toEqual({ kind: 'athlete', athleteId: SARA });
    expect(created.time).toBe('06:30');
  });

  it('para ESA atleta gana la suya, y la del grupo desaparece de su lista', async () => {
    const rows = await listBy(`athleteId=${SARA}`);
    const suya = rows.find((row) => row.overrideOf === 'gses-nat-mar');
    expect(suya?.title).toBe('Máster · adaptado a Sara');
    expect(ids(rows)).not.toContain('gses-nat-mar');
  });

  it('para el resto del grupo NO cambia nada', async () => {
    const rows = await listBy(`athleteId=${ANA}`);
    const original = rows.find((row) => row.id === 'gses-nat-mar');
    expect(original).toBeDefined();
    expect(original?.title).toBe('Máster · 2500m mixto');
  });

  it('la sesión del grupo sigue intacta en el listado del grupo', async () => {
    const rows = await listBy('groupId=grp-natacion-master');
    expect(rows.find((row) => row.id === 'gses-nat-mar')?.title).toBe('Máster · 2500m mixto');
  });

  it('editar DESPUÉS en ámbito grupo le cambia a todos y deja divergente a quien la tenía tocada', async () => {
    const response = await fetch(`${API}/training-sessions/gses-nat-mar`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        title: 'Máster · 2500m mixto (revisado)',
        scope: { kind: 'group', groupId: 'grp-natacion-master' },
      }),
    });
    expect(response.status).toBe(200);

    // A Ana, que no la había tocado, le llega el cambio.
    const deAna = await listBy(`athleteId=${ANA}`);
    expect(deAna.find((row) => row.id === 'gses-nat-mar')?.title).toBe(
      'Máster · 2500m mixto (revisado)',
    );

    // A Sara se le CONSERVA la suya, y ahora está marcada como divergente.
    const deSara = await listBy(`athleteId=${SARA}`);
    const suya = deSara.find((row) => row.overrideOf === 'gses-nat-mar');
    expect(suya?.title).toBe('Máster · adaptado a Sara');
    expect(suya?.divergedFromGroup).toBe(true);
  });

  it('409 not_group_member si el atleta no pertenece al grupo de la sesión', async () => {
    const response = await fetch(`${API}/training-sessions/gses-nat-mar`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        title: 'No debería aplicarse',
        scope: { kind: 'athlete', athleteId: DIEGO },
      }),
    });
    expect(response.status).toBe(409);
    expect((await response.json()).errorCode).toBe('not_group_member');
  });

  it('409 scope_not_allowed al editar una sesión personal desde el ámbito del grupo', async () => {
    const response = await fetch(`${API}/training-sessions/pses-marc-1`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        title: 'No debería aplicarse',
        scope: { kind: 'group', groupId: 'grp-triatlon-elite' },
      }),
    });
    expect(response.status).toBe(409);
    expect((await response.json()).errorCode).toBe('scope_not_allowed');
  });
});

describe('DELETE en ámbito ATLETA sobre una sesión de GRUPO → EXCLUSIÓN', () => {
  it('responde 201 con la excepción, no 204: no se ha borrado nada', async () => {
    const response = await fetch(`${API}/training-sessions/gses-run-mar?athleteId=ath-elena-cano`, {
      method: 'DELETE',
    });

    expect(response.status).toBe(201);
    const exception = await response.json();
    expect(() => contract.SessionExceptionSchema.parse(exception)).not.toThrow();
    expect(exception).toEqual({
      athleteId: 'ath-elena-cano',
      sessionId: 'gses-run-mar',
      kind: 'removed',
    });
  });

  it('desaparece del calendario de quien la excluyó…', async () => {
    expect(ids(await listBy('athleteId=ath-elena-cano'))).not.toContain('gses-run-mar');
  });

  it('…y sigue viva para el resto del grupo', async () => {
    expect(ids(await listBy('athleteId=ath-lucia-gomez'))).toContain('gses-run-mar');
    expect(ids(await listBy('groupId=grp-running-madrid'))).toContain('gses-run-mar');
  });

  it('repetir la exclusión es idempotente: no duplica ni falla', async () => {
    const response = await fetch(`${API}/training-sessions/gses-run-mar?athleteId=ath-elena-cano`, {
      method: 'DELETE',
    });
    expect(response.status).toBe(201);
    expect(ids(await listBy('athleteId=ath-elena-cano'))).not.toContain('gses-run-mar');
  });
});

describe('DELETE en ámbito GRUPO → baja de verdad', () => {
  it('responde 204 y desaparece para TODOS los miembros', async () => {
    const response = await fetch(`${API}/training-sessions/gses-btt-sab?groupId=grp-ciclismo-btt`, {
      method: 'DELETE',
    });
    expect(response.status).toBe(204);

    expect(ids(await listBy('groupId=grp-ciclismo-btt'))).not.toContain('gses-btt-sab');
    expect(ids(await listBy('athleteId=ath-pablo-ruiz'))).not.toContain('gses-btt-sab');
    expect(ids(await listBy(`athleteId=${JAVIER}`))).not.toContain('gses-btt-sab');
  });
});

describe('POST con `scope` de grupo → prescrita a todos de una vez', () => {
  it('nace en ámbito grupo y la ven sus miembros al instante', async () => {
    const response = await fetch(`${API}/training-sessions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        date: '2026-09-14',
        time: '08:00',
        seasonId: '2d580000-0000-4000-8000-000000000001',
        sportId: 'trail',
        title: 'Salida larga de grupo',
        scope: { kind: 'group', groupId: 'grp-trail-pirineos' },
      }),
    });

    expect(response.status).toBe(201);
    const created = await response.json();
    expect(created.scope).toEqual({
      kind: 'group',
      groupId: 'grp-trail-pirineos',
    });
    // Sin dueño: una sesión de grupo no es de nadie en particular.
    expect('athleteId' in created).toBe(false);

    const delGrupo = await listBy('groupId=grp-trail-pirineos');
    expect(ids(delGrupo)).toContain(created.id);

    const deDiego = await listBy(`athleteId=${DIEGO}`);
    const heredada = deDiego.find((row) => row.id === created.id);
    expect(heredada?.origin).toEqual({
      kind: 'group',
      groupId: 'grp-trail-pirineos',
      groupName: 'Trail Pirineos',
    });
  });

  it('404 group_not_found si el grupo no existe', async () => {
    const response = await fetch(`${API}/training-sessions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        date: '2026-09-14',
        time: '08:00',
        seasonId: 'season-x',
        sportId: 'running',
        scope: { kind: 'group', groupId: 'grp-fantasma' },
      }),
    });
    expect(response.status).toBe(404);
    expect((await response.json()).errorCode).toBe('group_not_found');
  });
});
