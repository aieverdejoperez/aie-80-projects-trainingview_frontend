// Crear un grupo — `POST athletes/groups` (mock).
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ EXISTE ESTA PRUEBA
//
// Dos motivos, y los dos son cicatrices:
//
// 1. **Los siete handlers de esta feature estuvieron comentados en bloque DOS VECES.**
//    El array se exportaba con un `/*` justo detrás del corchete: compilaba, el barril lo
//    registraba, y `athletesHandlers` era una lista vacía — así que cada petición se
//    escapaba al backend real y las cuatro pestañas caían en «No se pudo cargar». No lo
//    caza nada: no hay error de tipos, y un `grep` de `http.post` los ENCUENTRA, porque
//    las líneas comentadas casan igual. Esta prueba SÍ: si el array vuelve a quedarse
//    vacío, `onUnhandledRequest: 'error'` la pone roja.
//
// 2. **Lo que responde tiene que pasar el CONTRATO.** Es exactamente el fallo que hizo que
//    «Nueva factura» no funcionara nunca: un literal suelto con un valor fuera del enum,
//    que TypeScript no compara contra nada porque el objeto no se declara con el tipo.

import { setupServer } from 'msw/node';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const API = 'http://localhost/api/v1';
const server = setupServer();

type Contrato = typeof import('../contracts/athletes.contract');
type Handlers = typeof import('./athletes.handlers');
let contrato: Contrato;
let handlers: Handlers;

// La URL base se fija ANTES de importar: los handlers la leen con `getApiBaseUrl()` en el
// momento de definirse, así que importarlos antes los ata a otra base y MSW no intercepta.
beforeAll(async () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = API;
  handlers = await import('./athletes.handlers');
  contrato = await import('../contracts/athletes.contract');
  server.use(...handlers.athletesHandlers);
  server.listen({ onUnhandledRequest: 'error' });
});

afterAll(() => {
  server.close();
  process.env.NEXT_PUBLIC_API_BASE_URL = undefined;
});

function cuerpo(over: Record<string, unknown> = {}) {
  return {
    name: 'Grupo de prueba',
    sport: 'swimming',
    description: null,
    visibility: 'private',
    ...over,
  };
}

async function crear(body: Record<string, unknown>) {
  return await fetch(`${API}/athletes/groups`, {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'content-type': 'application/json' },
  });
}

describe('POST athletes/groups', () => {
  it('el array de handlers NO está vacío', () => {
    // El control barato del fallo que ya ha pasado dos veces. Si alguien vuelve a
    // comentar el bloque, esto es lo primero que se pone rojo y dice por qué.
    expect(handlers.athletesHandlers.length).toBeGreaterThan(5);
  });

  it('responde 201 y lo que devuelve PASA el contrato', async () => {
    const res = await crear(cuerpo({ name: 'Nadadores de la mañana' }));
    expect(res.status).toBe(201);

    const parsed = contrato.AthleteGroupSchema.safeParse(await res.json());
    expect(parsed.success, JSON.stringify(parsed.error?.issues ?? [], null, 2)).toBe(true);
  });

  it('el grupo nace con UN miembro y contigo de propietario', async () => {
    const grupo = (await (await crear(cuerpo({ name: 'Rodadores' }))).json()) as {
      memberCount: number;
      membership: string;
    };
    // Cero miembros al lado de tu nombre como propietario se contradice a sí mismo, y
    // además destapa el «1 miembros» de la tarjeta.
    expect(grupo.memberCount).toBe(1);
    expect(grupo.membership).toBe('owner');
  });

  it('el nombre del deporte sale del CATÁLOGO, no del code', async () => {
    const grupo = (await (await crear(cuerpo({ name: 'Escuela' }))).json()) as {
      sport: string;
      sportLabel: string;
    };
    expect(grupo.sport).toBe('swimming');
    // El contrato dice, con estas palabras, que el `code` no se enseña. Repitiéndolo,
    // la tarjeta recién creada salía con un chip que ponía «swimming» al lado de otras
    // que ponen «Triatlón».
    expect(grupo.sportLabel).not.toBe('swimming');
    expect(grupo.sportLabel.length).toBeGreaterThan(0);
  });

  it('aparece en el LISTADO, y arriba', async () => {
    await crear(cuerpo({ name: 'Los del sábado' }));

    const lista = (await (await fetch(`${API}/athletes/groups`)).json()) as {
      groups: Array<{ name: string }>;
    };
    expect(lista.groups[0]?.name).toBe('Los del sábado');

    // Y el listado entero sigue cumpliendo el contrato: la mitad del fallo de las
    // facturas era que la fila nueva tumbaba el `GET` siguiente.
    const parsed = contrato.AthleteGroupsResponseSchema.safeParse(lista);
    expect(parsed.success, JSON.stringify(parsed.error?.issues ?? [], null, 2)).toBe(true);
  });

  it('409 si ya tienes un grupo con ese nombre', async () => {
    await crear(cuerpo({ name: 'Repetido' }));
    const segundo = await crear(cuerpo({ name: 'repetido' }));
    // Sin mayúsculas: dos grupos tuyos que sólo se diferencian en la capitalización son
    // indistinguibles en el selector de la invitación, que es donde se acaba mandando
    // gente al que no era.
    expect(segundo.status).toBe(409);
  });

  it('CONTROL · un cuerpo incompleto se RECHAZA con 400', async () => {
    // Sin este caso, un handler que aceptara cualquier cosa pasaría todos los de
    // arriba: crearía grupos sin deporte que luego no se pueden pintar.
    expect((await crear(cuerpo({ name: '  ' }))).status).toBe(400);
    expect((await crear(cuerpo({ sport: undefined }))).status).toBe(400);
  });
});
