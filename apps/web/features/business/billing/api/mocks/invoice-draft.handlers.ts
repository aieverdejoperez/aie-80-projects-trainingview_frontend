// MSW handler — POST business/invoices (emitir una factura nueva).
//
// Archivo aparte de `business-invoices.handlers.ts` a propósito: ese lo están tocando en
// paralelo y un handler nuevo aquí no genera conflicto.
//
// La factura creada se guarda EN MEMORIA y se sirve luego por `GET business/invoices` y
// `GET business/invoices/{id}`. Sin eso el mock mentiría: devolvería 201, la pantalla
// invalidaría la query y la factura no aparecería en la tabla — indistinguible de "el
// botón no funciona", que es justo lo que había que arreglar.

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import businessClientsFx from '../../../clients/api/mocks/fixtures/business-clients.json';
import businessInvoicesFx from './fixtures/business-invoices.json';

const API = getApiBaseUrl();

/** Facturas creadas en esta sesión del navegador. */
const created: Record<string, unknown>[] = [];

/** Número de serie correlativo. Un borrador NO lo lleva: todavía no es una factura. */
let nextNumber = 1000;

function iso(daysFromNow: number): string {
  return new Date(Date.now() + daysFromNow * 86400000).toISOString();
}

/** Datos fiscales del emisor. En real salen del perfil de negocio del coach. */
/**
 * Nombre del cliente a partir de su id.
 *
 * El fixture de clientes es la unica lista de clientes que existe en modo mock, asi que es
 * de donde tiene que salir. Si el id no esta —un cliente recien creado en esta sesion, que
 * vive solo en memoria del handler de clientes— se devuelve `null` para que el contrato lo
 * rechace en vez de colar un nombre inventado: `customer.name` es un campo de una FACTURA.
 */
function nombreDeCliente(clientId: string): string {
  const fila = (businessClientsFx.clients as Array<{ id: string; name: string }>).find(
    (c) => c.id === clientId,
  );
  return fila?.name ?? 'Cliente sin nombre';
}

const ISSUER = {
  name: 'Laurent Coaching SL',
  taxId: 'B12345678',
  address: 'Carrer de Mallorca 123',
  postalCode: '08036',
  city: 'Barcelona',
  country: 'ES',
  email: 'facturacion@laurentcoaching.test',
};

export const invoiceDraftHandlers = [
  // El LISTADO tiene que incluir lo creado en esta sesión. Va antes que el handler del
  // fixture para poder mezclar; devuelve fixture + creadas, las nuevas primero.
  //
  // Y APLICA EL FILTRO `clientId` aquí, no sólo en el handler del fixture: como éste va
  // primero, es el único que llega a contestar. Filtrar sólo allí dejaba el parámetro sin
  // efecto y la pantalla enseñaba la cartera entera diciendo "Facturas de Marc Vidal" —
  // exactamente la clase de mentira que estos mocks existen para no cometer.
  http.get(`${API}/business/invoices`, ({ request }) => {
    const clientId = new URL(request.url).searchParams.get('clientId');
    const all = [...createdInvoiceRows(), ...businessInvoicesFx.invoices];
    return HttpResponse.json({
      // Cliente desconocido → 200 con la lista vacía, nunca 404: "este cliente no tiene
      // facturas" es una respuesta, no un error de la pantalla.
      invoices: clientId ? all.filter((invoice) => invoice.clientId === clientId) : all,
    });
  }),

  // Detalle de una factura creada aquí. Si el id no es de esta sesión no devuelve nada y
  // MSW cae al handler del fixture, que es quien sabe de las de siempre.
  http.get(`${API}/business/invoices/:id`, ({ params }) => {
    const found = createdInvoiceDetail(String(params.id));
    return found ? HttpResponse.json(found) : undefined;
  }),

  http.post(`${API}/business/invoices`, async ({ request }) => {
    const body = (await request.json()) as {
      clientId: string;
      lines: {
        serviceId: string | null;
        description: string;
        quantity: number;
        unitPriceCents: number;
        vatRate: number;
      }[];
      recurrence: string;
      withholdingRate: number;
      dueInDays: number;
      notes: string | null;
      issue: boolean;
    };

    // Mismo redondeo que el cliente: por línea, nunca sobre el total.
    let subtotalCents = 0;
    let vatCents = 0;
    const lines = body.lines.map((line, i) => {
      const base = Math.round(line.quantity * line.unitPriceCents);
      subtotalCents += base;
      vatCents += Math.round((base * line.vatRate) / 100);
      return {
        id: `line-new-${nextNumber}-${i}`,
        description: line.description,
        quantity: line.quantity,
        unitPriceCents: line.unitPriceCents,
        vatRate: line.vatRate,
        subtotalCents: base,
      };
    });
    const withholdingCents = Math.round((subtotalCents * body.withholdingRate) / 100);

    const number = nextNumber++;
    const id = `inv-new-${number}`;
    const issued = body.issue;

    const invoice = {
      id,
      // Un borrador no tiene número asignado: su referencia lo dice.
      reference: issued ? `F-2026-${number}` : `BORRADOR-${number}`,
      series: 'F-2026',
      number,
      // `"invoice"` NO es un valor del enum: `InvoiceKindSchema` es
      // `["standard","rectification"]` (business-invoices.contract.ts:73). Con el valor
      // malo, `createInvoice()` lanzaba SIEMPRE y «Nueva factura» no funcionaba nunca —
      // y ademas la fila envenenada se quedaba en `created[]`, asi que el siguiente
      // `GET business/invoices` tambien reventaba y dejaba la pantalla entera en error.
      kind: 'standard',
      status: issued ? 'sent' : 'planned',
      currency: 'EUR',
      issuedAtUtc: iso(0),
      dueAtUtc: iso(body.dueInDays),
      sentAtUtc: issued ? iso(0) : null,
      paidAtUtc: null,
      issuer: ISSUER,
      customer: {
        // EL NOMBRE SALE DEL CLIENTE ELEGIDO, no de la palabra «Cliente». Estaba escrito
        // a pelo e ignoraba `body.clientId`: elegias a Ana Serrano y la factura salia a
        // nombre de «Cliente». Una factura con el destinatario equivocado no es un
        // detalle cosmetico.
        name: nombreDeCliente(body.clientId),
        taxId: '00000000X',
        address: '—',
        postalCode: '00000',
        city: '—',
        country: 'ES',
        email: null,
      },
      clientId: body.clientId,
      clientName: nombreDeCliente(body.clientId),
      lines,
      totals: {
        subtotalCents,
        vatCents,
        withholdingRate: body.withholdingRate,
        withholdingCents,
        totalCents: subtotalCents + vatCents - withholdingCents,
      },
      paymentMethod: null,
      paymentReference: null,
      notes: body.notes,
      rectifies: null,
      rectifiedBy: null,
    };

    created.push(invoice);
    return HttpResponse.json(invoice, { status: 201 });
  }),
];

/** Las creadas en esta sesión, en forma de FILA de listado. Las consume el handler del GET. */
export function createdInvoiceRows() {
  return created.map((inv) => ({
    id: inv.id,
    reference: inv.reference,
    kind: inv.kind,
    clientId: inv.clientId,
    clientName: inv.clientName,
    amountCents: (inv.totals as { totalCents: number }).totalCents,
    currency: inv.currency,
    status: inv.status,
    issuedAtUtc: inv.issuedAtUtc,
    dueAtUtc: inv.dueAtUtc,
  }));
}

/** Detalle de una factura creada en esta sesión, o `undefined`. */
export function createdInvoiceDetail(id: string) {
  return created.find((inv) => inv.id === id);
}
