// Emitir una factura — `POST business/invoices` (mock).
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ EXISTE ESTA PRUEBA, Y QUÉ SE ESCAPÓ SIN ELLA
//
// El handler emitía `kind: "invoice"`. El contrato dice
// `InvoiceKindSchema = z.enum(["standard", "rectification"])`
// (business-invoices.contract.ts:73). O sea: **«Nueva factura» fallaba SIEMPRE** en modo
// mock, y no en un caso raro — en el único camino que hay para emitir una factura.
//
// Y fallaba dos veces. La factura envenenada se quedaba en la lista de creadas de esta
// sesión, así que el siguiente `GET business/invoices` también devolvía la fila mala y
// `BusinessInvoicesResponseSchema.parse` reventaba: la pantalla de Facturación entera se
// quedaba en estado de error hasta recargar. Un fallo al crear se convertía en una
// pantalla muerta.
//
// Nada se puso rojo porque **no había ninguna prueba que importara este handler**. El
// typecheck no lo ve: el objeto se construye como literal suelto y nunca se declara con
// el tipo del contrato, así que TypeScript no tiene contra qué compararlo.
//
// Por eso esta prueba no comprueba «el handler responde 201»: comprueba que lo que
// responde **PASA EL CONTRATO**, que es la única condición que importa y la que faltaba.

import { setupServer } from 'msw/node';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import businessClientsFx from '../../../clients/api/mocks/fixtures/business-clients.json';

const API = 'http://localhost/api/v1';
const server = setupServer();

type Contrato = typeof import('../contracts/business-invoices.contract');
type Handlers = typeof import('./invoice-draft.handlers');
let contrato: Contrato;
let handlers: Handlers;

// La URL base se fija ANTES de importar nada: los handlers la leen con `getApiBaseUrl()`
// en el momento de definirse, asi que importarlos antes los ata a otra base y MSW no
// intercepta. Es el mismo orden que usa `profile-put.handlers.test.ts`.
beforeAll(async () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = API;
  handlers = await import('./invoice-draft.handlers');
  contrato = await import('../contracts/business-invoices.contract');
  server.use(...handlers.invoiceDraftHandlers);
  server.listen({ onUnhandledRequest: 'error' });
});

afterAll(() => {
  server.close();
  process.env.NEXT_PUBLIC_API_BASE_URL = undefined;
});

/** El primer cliente del fixture: el que se elegiría en la pantalla. */
const CLIENTE = (businessClientsFx.clients as Array<{ id: string; name: string }>)[0];

/** Cuerpo mínimo que manda el modal de nueva factura. */
function cuerpo(overrides: Record<string, unknown> = {}) {
  return {
    clientId: CLIENTE?.id ?? 'cli_001',
    lines: [
      {
        serviceId: null,
        description: 'Plan de entrenamiento · agosto',
        quantity: 1,
        unitPriceCents: 18000,
        vatRate: 21,
      },
    ],
    recurrence: 'none',
    withholdingRate: 0,
    dueInDays: 30,
    notes: null,
    issue: false,
    ...overrides,
  };
}

/** Emite una factura contra el handler y devuelve el JSON que responde. */
async function emitir(body: Record<string, unknown>): Promise<unknown> {
  const response = await fetch(`${API}/business/invoices`, {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'content-type': 'application/json' },
  });

  // CONTROL DEL PROPIO INSTRUMENTO: `onUnhandledRequest: 'error'` hace que una peticion
  // que NO intercepte ningun handler falle en vez de escaparse. Sin esto, un cambio de
  // ruta dejaria la sonda sin ejecutar nada y los casos de abajo pasarian en verde.
  expect(response.status).toBe(201);
  return await response.json();
}

describe('POST business/invoices — la factura emitida cumple el contrato', () => {
  it('el detalle que devuelve PASA el esquema del contrato', async () => {
    const emitida = await emitir(cuerpo());

    // Éste es el caso que estaba en rojo con `kind: "invoice"`.
    const parsed = contrato.BusinessInvoiceDetailSchema.safeParse(emitida);
    expect(parsed.success, JSON.stringify(parsed.error?.issues ?? [], null, 2)).toBe(true);
  });

  it('la FILA que entra en el listado también pasa el esquema del listado', async () => {
    // La segunda mitad del fallo: la fila envenenada tumbaba el `GET` siguiente, y con él
    // la pantalla entera. Comprobar sólo el detalle no lo habría cazado.
    await emitir(cuerpo());

    const parsed = contrato.BusinessInvoicesResponseSchema.safeParse({
      invoices: handlers.createdInvoiceRows(),
    });
    expect(parsed.success, JSON.stringify(parsed.error?.issues ?? [], null, 2)).toBe(true);
  });

  it('la factura sale a nombre del CLIENTE ELEGIDO, no de «Cliente»', async () => {
    const emitida = (await emitir(cuerpo())) as {
      clientName: string;
      customer: { name: string };
    };

    expect(emitida.clientName).toBe(CLIENTE?.name);
    expect(emitida.customer.name).toBe(CLIENTE?.name);
    // Y el control: que no se haya quedado la palabra genérica en ninguno de los dos.
    expect(emitida.clientName).not.toBe('Cliente');
  });

  it('CONTROL · un `kind` fuera del enum es RECHAZADO por el esquema', async () => {
    // Sin este caso, los tres de arriba pasarían igual con un esquema que aceptara
    // cualquier cosa — y entonces no estarían midiendo nada.
    const emitida = (await emitir(cuerpo())) as Record<string, unknown>;
    const envenenada = { ...emitida, kind: 'invoice' };

    expect(contrato.BusinessInvoiceDetailSchema.safeParse(envenenada).success).toBe(false);
  });
});
