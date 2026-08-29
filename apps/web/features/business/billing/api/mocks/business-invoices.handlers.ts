// MSW handlers — BUSINESS / billing (listado, detalle y ciclo de vida de la factura).
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️ El AppApi NO expone hoy business/*. Estos
// handlers son la spec ejecutable que permite desarrollar la facturación sin backend.
// Contrato: features/business/billing/api/contracts/business-invoices.contract.ts.
//
// Los handlers respetan las MISMAS reglas de dominio que el contrato documenta: no hay
// forma de borrar ni editar una factura emitida, las transiciones ilegales devuelven 409
// y la rectificación crea un documento NUEVO en vez de tocar el original.

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import businessInvoiceDetailsFx from './fixtures/business-invoice-details.json';
import businessInvoicesFx from './fixtures/business-invoices.json';

import { PaymentMethodSchema } from '../contracts/business-invoices.contract';
import type {
  BusinessInvoice,
  BusinessInvoiceDetail,
} from '../contracts/business-invoices.contract';

const API = getApiBaseUrl();

// LOS TIPOS SALEN DEL CONTRATO, NO DEL FIXTURE.
//
// Derivarlos del JSON daba una union de formas literales —una entrada con
// `rectifiedBy: null` y otra con objeto son tipos distintos— que no deja construir un
// detalle nuevo, y sobre todo NO comprueba nada: el fixture es su propia verdad.
//
// Atados al contrato, TypeScript compara el mock contra el esquema. Es exactamente la
// comprobacion que faltaba cuando `invoice-draft.handlers.ts` emitia `kind: "invoice"`
// contra un enum que solo acepta `standard | rectification`.
type Detalle = BusinessInvoiceDetail;
type Fila = BusinessInvoice;

/**
 * Mapa id → detalle, MUTABLE y copiado del fixture.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * POR QUÉ ES UNA COPIA Y POR QUÉ SE ESCRIBE EN ELLA
 *
 * Los handlers de enviar, cobrar y rectificar devolvían `{ ...detail, status: "sent" }`
 * y NO guardaban nada. La mutación respondía 200, el contenedor invalidaba la consulta
 * (billing-container.tsx:71-77) y el refetch traía el estado ANTERIOR.
 *
 * En pantalla eso se ve así: pulsas «Enviar», el botón gira, todo sale bien… y la factura
 * sigue en borrador. Sin ningún error. Es el fallo más caro de esta pantalla precisamente
 * porque se lee como éxito.
 *
 * Y en «Rectificar» era peor: creaba una factura con id `<id>_rect` que no se guardaba en
 * ningún sitio, y el panel saltaba a ella — o sea, a un 404.
 *
 * Se copia en profundidad porque el fixture importado se comparte entre suites de test:
 * escribir directamente sobre él filtra estado de una prueba a la siguiente.
 */
const details: Record<string, Detalle> = structuredClone(
  businessInvoiceDetailsFx as unknown as Record<string, Detalle>,
);

/** Listado, mutable por el mismo motivo: una factura enviada cambia de estado EN LA LISTA. */
const filas: Fila[] = structuredClone(businessInvoicesFx.invoices as unknown as Fila[]);

/** Guarda el detalle y refleja el cambio en la fila del listado, que es otra proyección. */
function guardar(detalle: Detalle): Detalle {
  details[detalle.id] = detalle;

  const fila: Fila = {
    id: detalle.id,
    reference: detalle.reference,
    kind: detalle.kind,
    clientId: detalle.clientId,
    clientName: detalle.clientName,
    amountCents: detalle.totals.totalCents,
    currency: detalle.currency,
    status: detalle.status,
    issuedAtUtc: detalle.issuedAtUtc,
    dueAtUtc: detalle.dueAtUtc,
  } as Fila;

  const i = filas.findIndex((f) => f.id === detalle.id);
  if (i >= 0) filas[i] = fila;
  else filas.unshift(fila);

  return detalle;
}

const NOT_FOUND = { message: 'Invoice not found' };

/**
 * Transliteraci\u00f3n a ASCII de las letras acentuadas que aparecen en los fixtures.
 * Se hace con una tabla y no con `normalize('NFD')` + rango de diacr\u00edticos porque una
 * clase de caracteres que incluye combinantes es ambigua (y Biome la proh\u00edbe con raz\u00f3n).
 */
const ASCII_FOLD: Record<string, string> = {
  \u00e1: 'a',
  \u00e0: 'a',
  \u00e4: 'a',
  \u00e9: 'e',
  \u00e8: 'e',
  \u00eb: 'e',
  \u00ed: 'i',
  \u00ec: 'i',
  \u00ef: 'i',
  \u00f3: 'o',
  \u00f2: 'o',
  \u00f6: 'o',
  \u00fa: 'u',
  \u00f9: 'u',
  \u00fc: 'u',
  \u00f1: 'n',
  \u00e7: 'c',
  \u00c1: 'A',
  \u00c9: 'E',
  \u00cd: 'I',
  \u00d3: 'O',
  \u00da: 'U',
  \u00d1: 'N',
  \u00c7: 'C',
};

/**
 * PDF mínimo pero VÁLIDO (con su tabla xref calculada), para que el botón de descarga
 * haga lo que dice en vez de bajar un archivo roto. El render de verdad es del backend:
 * esto sólo demuestra que el flujo de descarga está cableado de punta a punta.
 */
function buildPlaceholderPdf(lines: string[]): Uint8Array {
  const content = lines
    .map((text, index) => {
      // Sin acentos: el PDF va en WinAnsi y no merece la pena empotrar una fuente.
      const safe = Array.from(text)
        .map((char) => ASCII_FOLD[char] ?? char)
        .join('')
        .replace(/[()\\]/g, '');
      return `BT /F1 ${index === 0 ? 18 : 11} Tf 60 ${770 - index * 26} Td (${safe}) Tj ET`;
    })
    .join('\n');

  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [];
  objects.forEach((body, index) => {
    offsets.push(pdf.length);
    pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) {
    pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  return new TextEncoder().encode(pdf);
}

export const businessInvoicesHandlers = [
  // GET business/invoices → { invoices: BusinessInvoice[] }.
  http.get(`${API}/business/invoices`, ({ request }) => {
    // `clientId` OPCIONAL: es como se llega desde la ficha de un atleta ("Facturas").
    // Un cliente desconocido devuelve 200 con la lista vacía, nunca 404: "este cliente
    // no tiene facturas" es una respuesta, no un error de la pantalla.
    const clientId = new URL(request.url).searchParams.get('clientId');
    if (!clientId) return HttpResponse.json({ invoices: filas });
    return HttpResponse.json({
      invoices: filas.filter((invoice) => invoice.clientId === clientId),
    });
  }),

  // GET business/invoices/:id/pdf → application/pdf.
  // 409 en un borrador: sin número asignado no hay documento que entregar.
  http.get(`${API}/business/invoices/:id/pdf`, ({ params }) => {
    const detail = details[String(params.id)];
    if (!detail) return HttpResponse.json(NOT_FOUND, { status: 404 });
    if (detail.status === 'planned') {
      return HttpResponse.json({ message: 'A draft has no document yet' }, { status: 409 });
    }
    const pdf = buildPlaceholderPdf([
      `Factura ${detail.reference}`,
      `${detail.issuer.name} - ${detail.issuer.taxId}`,
      `Cliente: ${detail.customer.name} - ${detail.customer.taxId}`,
      `Base imponible: ${(detail.totals.subtotalCents / 100).toFixed(2)} ${detail.currency}`,
      `IVA: ${(detail.totals.vatCents / 100).toFixed(2)} ${detail.currency}`,
      `Retencion IRPF: -${(detail.totals.withholdingCents / 100).toFixed(2)} ${detail.currency}`,
      `TOTAL: ${(detail.totals.totalCents / 100).toFixed(2)} ${detail.currency}`,
    ]);
    return HttpResponse.arrayBuffer(pdf.buffer as ArrayBuffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${detail.reference}.pdf"`,
      },
    });
  }),

  // POST business/invoices/:id/send → draft → sent.
  http.post(`${API}/business/invoices/:id/send`, ({ params }) => {
    const detail = details[String(params.id)];
    if (!detail) return HttpResponse.json(NOT_FOUND, { status: 404 });
    if (detail.status !== 'planned') {
      return HttpResponse.json({ message: 'Only a draft can be sent' }, { status: 409 });
    }
    return HttpResponse.json(
      guardar({
        ...detail,
        status: 'sent',
        sentAtUtc: new Date().toISOString(),
      }),
    );
  }),

  // POST business/invoices/:id/payments → sent|overdue → paid.
  http.post(`${API}/business/invoices/:id/payments`, async ({ params, request }) => {
    const detail = details[String(params.id)];
    if (!detail) return HttpResponse.json(NOT_FOUND, { status: 404 });
    if (detail.status !== 'sent' && detail.status !== 'overdue') {
      return HttpResponse.json({ message: 'Invoice is not collectable' }, { status: 409 });
    }
    const body = (await request.json()) as {
      method?: string;
      paidAtUtc?: string;
    };

    // LA FORMA DE COBRO SE VALIDA CONTRA EL ENUM, no se copia tal cual.
    // El cuerpo llega como JSON libre: sin esto, un `method: "bitcoin"` se guardaba
    // y el siguiente `GET` del detalle reventaba contra el contrato — el mismo modo
    // de fallo que dejaba la pantalla de Facturacion muerta al crear una factura.
    // 400 y no 500: es el cliente quien manda algo que no existe.
    const metodo = PaymentMethodSchema.safeParse(body.method);
    if (body.method !== undefined && !metodo.success) {
      return HttpResponse.json(
        { message: `Unknown payment method: ${body.method}` },
        { status: 400 },
      );
    }

    return HttpResponse.json(
      guardar({
        ...detail,
        status: 'paid',
        paidAtUtc: body.paidAtUtc ?? new Date().toISOString(),
        paymentMethod: metodo.success ? metodo.data : detail.paymentMethod,
      }),
    );
  }),

  // POST business/invoices/:id/rectifications → 201 con la NUEVA factura (serie R).
  // El original no se toca aquí: el backend lo pasaría a 'rectified' en la misma
  // transacción, y el front lo ve al refrescar el listado.
  http.post(`${API}/business/invoices/:id/rectifications`, ({ params }) => {
    const detail = details[String(params.id)];
    if (!detail) return HttpResponse.json(NOT_FOUND, { status: 404 });
    if (detail.status === 'planned') {
      return HttpResponse.json({ message: 'A draft cannot be rectified' }, { status: 409 });
    }
    if (detail.rectifiedBy !== null) {
      return HttpResponse.json({ message: 'Invoice already rectified' }, { status: 409 });
    }
    const issuedAtUtc = new Date().toISOString();
    const number = 2; // el mock no lleva contador de serie; el backend sí.
    // LA RECTIFICATIVA SE GUARDA, Y EL ORIGINAL TAMBIEN SE ACTUALIZA.
    //
    // Antes se devolvia un documento con id `<id>_rect` que no se guardaba en ningun
    // sitio; el contenedor salta a ese id (billing-container.tsx:110) y el `GET` del
    // detalle daba 404, asi que el panel moria justo despues de rectificar.
    //
    // Y el original se quedaba con `rectifiedBy: null`, asi que se podia rectificar la
    // misma factura una y otra vez — la propia guarda de 409 de arriba no llegaba a
    // dispararse nunca.
    const rectificativa = guardar({
      ...detail,
      id: `${detail.id}_rect`,
      reference: `R-2026-${String(number).padStart(4, '0')}`,
      series: 'R',
      number,
      kind: 'rectification',
      status: 'sent',
      issuedAtUtc,
      dueAtUtc: issuedAtUtc,
      sentAtUtc: issuedAtUtc,
      paidAtUtc: null,
      // Una rectificativa por anulación lleva los importes en negativo.
      lines: detail.lines.map((line) => ({
        ...line,
        description: `Anulacion de ${detail.reference}`,
        unitPriceCents: -line.unitPriceCents,
        subtotalCents: -line.subtotalCents,
      })),
      totals: {
        ...detail.totals,
        subtotalCents: -detail.totals.subtotalCents,
        vatCents: -detail.totals.vatCents,
        withholdingCents: -detail.totals.withholdingCents,
        totalCents: -detail.totals.totalCents,
      },
      rectifies: {
        id: detail.id,
        reference: detail.reference,
        issuedAtUtc: detail.issuedAtUtc,
      },
      rectifiedBy: null,
    });

    guardar({
      ...detail,
      status: 'rectified',
      rectifiedBy: {
        id: rectificativa.id,
        reference: rectificativa.reference,
        issuedAtUtc: rectificativa.issuedAtUtc,
      },
    });

    return HttpResponse.json(rectificativa, { status: 201 });
  }),

  // DELETE business/invoices/:id → 204 SÓLO si es borrador. En cualquier otro caso 409:
  // una factura emitida no se borra, se rectifica.
  http.delete(`${API}/business/invoices/:id`, ({ params }) => {
    const detail = details[String(params.id)];
    if (!detail) return HttpResponse.json(NOT_FOUND, { status: 404 });
    if (detail.status !== 'planned') {
      return HttpResponse.json(
        {
          message: 'An issued invoice cannot be deleted; issue a rectification instead',
        },
        { status: 409 },
      );
    }
    return new HttpResponse(null, { status: 204 });
  }),

  // GET business/invoices/:id → detalle imprimible.
  http.get(`${API}/business/invoices/:id`, ({ params }) => {
    const detail = details[String(params.id)];
    if (!detail) return HttpResponse.json(NOT_FOUND, { status: 404 });
    return HttpResponse.json(detail);
  }),
];
