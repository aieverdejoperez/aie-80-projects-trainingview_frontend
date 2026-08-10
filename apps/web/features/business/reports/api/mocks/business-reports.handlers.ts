// @ts-nocheck
// MSW handlers — BUSINESS / informes.
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️ El AppApi NO expone hoy business/*. Este handler es la
// SPEC EJECUTABLE del backend que falta.
// Contrato: features/business/reports/api/contracts/business-reports.contract.ts
//
// ─────────────────────────────────────────────────────────────────────────────
// INFORMES NO TIENE FIXTURE PROPIO. NI UNO.
// ─────────────────────────────────────────────────────────────────────────────
//
// La versión anterior servía `fixtures/business-reports.json`: tres series escritas a mano.
// El resultado era el previsible —Informes decía un ingreso y el Resumen decía otro— y eso
// no es un desajuste cosmético: son dos pantallas del mismo producto contando dos verdades
// distintas sobre el mismo dinero.
//
// Aquí TODO se deriva de las fuentes que ya ven las demás pantallas:
//   · suscripciones → MRR, rentabilidad por servicio, ingreso en riesgo;
//   · facturas      → facturado, cobrado, pendiente, vencido, rectificado;
//   · clientes      → cartera sobre la que se mide la retención;
//   · y la SERIE HISTÓRICA se lee del fixture del RESUMEN (business-dashboard.json), que es
//     donde vive, en vez de copiarse. Copiarla habría sido volver al problema: dos copias
//     divergen en cuanto alguien toca una.
//
// La cifra del mes en curso NO se toma de la serie: se calcula igual que la caja del
// Resumen (cargos de suscripción con fecha dentro del mes), así que las dos pantallas
// enseñan el mismo número por construcción, no por coincidencia.

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import invoicesFx from '../../../billing/api/mocks/fixtures/business-invoices.json';
import { readClients } from '../../../clients/api/mocks/clients-store';
import businessDashboardFx from '../../../dashboard/api/mocks/fixtures/business-dashboard.json';
import { readServices } from '../../../services/api/mocks/services-store';
import type { Subscription } from '../../../subscriptions/api/contracts/business-subscriptions.contract';
import { readSubscriptionsFixture } from '../../../subscriptions/api/mocks/business-subscriptions.handlers';
import {
  isLive,
  monthKey,
  monthlyValueCents,
  mrrCents,
  needsAttention,
  willFail,
} from '../../../subscriptions/lib/subscription-billing';
import type {
  BusinessReports,
  ReportsCollection,
  ReportsRetentionPoint,
  ReportsService,
} from '../contracts/business-reports.contract';

const API = getApiBaseUrl();

/**
 * «Hoy» del mock, anclado al reloj de la fixture del Resumen y NO al reloj real: las series
 * y las facturas están escritas alrededor del 7 de agosto de 2026, así que `new Date()`
 * haría envejecer la pantalla sola y dentro de un mes el informe saldría vacío.
 */
const NOW = new Date(businessDashboardFx.generatedAtUtc);

function toIso(date: Date): string {
  return date.toISOString().replace('.000Z', '+00:00');
}

/** Mes siguiente al de una clave `YYYY-MM`. `mm` sin restarle 1 ya es el mes de después. */
function nextMonthKey(month: string): string {
  const parts = month.split('-');
  return monthKey(new Date(Date.UTC(Number(parts[0] ?? 0), Number(parts[1] ?? 1), 1)));
}

// ─── La caja del mes ───────────────────────────────────────────────────────

/**
 * Facturación prevista del mes en curso. Es EXACTAMENTE el mismo cálculo que hace el
 * Resumen (`collections()` en business-dashboard.handlers.ts): todos los cargos de
 * suscripción viva con fecha dentro del mes, los que ya pasaron y los que faltan.
 *
 * Está duplicado a propósito y no extraído a una librería común: el handler de informes y
 * el de resumen son dos endpoints que el backend real implementará por separado, y lo que
 * garantiza que coincidan no es compartir una función en el mock, sino que el TEST lo
 * comprueba contra las dos respuestas. Compartir código aquí escondería una divergencia
 * real del backend detrás de un mock que no puede fallar.
 */
function currentMonthCents(subscriptions: Subscription[]): number {
  const current = monthKey(NOW);
  let total = 0;
  for (const sub of subscriptions.filter(isLive)) {
    if (sub.lastChargeAtUtc !== null && monthKey(sub.lastChargeAtUtc) === current) {
      total += sub.agreedPriceCents;
    }
    if (sub.nextChargeAtUtc !== null && monthKey(sub.nextChargeAtUtc) === current) {
      total += sub.agreedPriceCents;
    }
  }
  return total;
}

// ─── Facturado frente a cobrado ────────────────────────────────────────────

/**
 * El estado real del cobro.
 *
 * Los BORRADORES no cuentan: una factura sin emitir no se ha reclamado a nadie, y meterla
 * inflaría lo facturado con dinero que el cliente ni sabe que existe. Las RECTIFICADAS
 * tampoco cuentan como emitido —están anuladas— pero se declaran aparte, porque un mes con
 * muchas rectificativas es una señal de que algo se está facturando mal.
 */
function collection(): ReportsCollection {
  const invoices = invoicesFx.invoices;
  const sum = (list: typeof invoices) => list.reduce((acc, inv) => acc + inv.amountCents, 0);

  const collectedCents = sum(invoices.filter((inv) => inv.status === 'paid'));
  const outstandingCents = sum(invoices.filter((inv) => inv.status === 'sent'));
  const overdue = invoices.filter((inv) => inv.status === 'overdue');
  const overdueCents = sum(overdue);
  const rectifiedCents = sum(invoices.filter((inv) => inv.status === 'rectified'));

  // La identidad la exige el schema: emitido = cobrado + pendiente + vencido.
  const invoicedCents = collectedCents + outstandingCents + overdueCents;

  return {
    invoicedCents,
    collectedCents,
    outstandingCents,
    overdueCents,
    rectifiedCents,
    overdueInvoices: overdue.length,
    collectedPct: invoicedCents > 0 ? Math.round((collectedCents / invoicedCents) * 100) : 0,
  };
}

// ─── Rentabilidad por servicio ─────────────────────────────────────────────

/**
 * Qué servicio deja más AL MES. La normalización es lo que hace la comparación honesta: sin
 * ella el «Plan Élite anual» de 960 € parecería diez veces mejor que el mensual de 90 € el
 * mes que se cobra, y nulo los once restantes.
 *
 * Se listan también los servicios ARCHIVADOS que conservan clientes: dejar de vender algo no
 * hace desaparecer el ingreso que sigue entrando por ello, y esconderlo del informe haría
 * que las cuotas no sumaran el total.
 */
function services(subscriptions: Subscription[], totalMrrCents: number): ReportsService[] {
  const catalog = readServices();

  return (
    catalog
      .map((service) => {
        const live = subscriptions.filter((sub) => sub.serviceId === service.id && isLive(sub));
        const serviceMrr = live.reduce((acc, sub) => acc + monthlyValueCents(sub), 0);
        return {
          serviceId: service.id,
          name: service.name,
          liveSubscriptions: live.length,
          mrrCents: serviceMrr,
          sharePct: totalMrrCents > 0 ? Math.round((serviceMrr / totalMrrCents) * 100) : 0,
          avgTicketCents: live.length > 0 ? Math.round(serviceMrr / live.length) : 0,
          archived: !service.active,
        } satisfies ReportsService;
      })
      // Un servicio sin nadie dentro no aporta nada al informe de rentabilidad: sería una
      // fila de ceros ocupando sitio.
      .filter((row) => row.liveSubscriptions > 0)
      .sort((a, b) => b.mrrCents - a.mrrCents)
  );
}

// ─── Retención ─────────────────────────────────────────────────────────────

/**
 * Retención mes a mes, reconstruida hacia atrás desde la cartera de hoy.
 *
 * Se parte del número de clientes actual y se deshace el movimiento de cada mes (restando
 * las altas y sumando las bajas) para saber con cuántos se empezó. Es la única forma
 * honesta de calcularlo sin un histórico de cartera guardado; el backend real, que sí
 * tendrá ese histórico, hará la cuenta directa y el resultado será el mismo.
 */
function retention(
  trend: { month: string; newClients: number; churnedClients: number }[],
  clientsNow: number,
): ReportsRetentionPoint[] {
  // Cartera al FINAL del último mes de la serie.
  let endOfMonth = clientsNow;
  const backwards: ReportsRetentionPoint[] = [];

  for (const point of [...trend].reverse()) {
    const startedWith = endOfMonth - point.newClients + point.churnedClients;
    backwards.push({
      month: point.month,
      startedWith: Math.max(0, startedWith),
      churned: point.churnedClients,
      retentionPct:
        startedWith > 0
          ? Math.max(
              0,
              Math.min(100, Math.round(((startedWith - point.churnedClients) / startedWith) * 100)),
            )
          : 100,
    });
    endOfMonth = startedWith;
  }

  return backwards.reverse();
}

// ─── Informe ───────────────────────────────────────────────────────────────

function buildReports(): BusinessReports {
  const subscriptions = readSubscriptionsFixture();
  const current = monthKey(NOW);
  const monthCents = currentMonthCents(subscriptions);

  // La serie sale del fixture del RESUMEN, con el mes en curso sustituido por la previsión
  // recién calculada. Es la misma operación que hace el Resumen: por eso las dos coinciden.
  const revenue = businessDashboardFx.revenueTrend.map((point) => ({
    month: point.month,
    amountCents: point.month === current ? monthCents : point.amountCents,
    partial: point.month === current,
    newClients: point.newClients,
    churnedClients: point.churnedClients,
  }));

  // Los agregados se calculan sobre los meses CERRADOS. Meter el mes a medias hunde la
  // media y convierte el listón del gráfico en ruido.
  const closed = revenue.filter((point) => !point.partial);
  const averageCents =
    closed.length > 0
      ? Math.round(closed.reduce((acc, p) => acc + p.amountCents, 0) / closed.length)
      : 0;
  const last = closed[closed.length - 1];
  const previous = closed[closed.length - 2];
  const deltaPct =
    last && previous && previous.amountCents > 0
      ? Math.round(((last.amountCents - previous.amountCents) / previous.amountCents) * 100)
      : null;

  const live = subscriptions.filter(isLive);
  const totalMrr = mrrCents(subscriptions);
  // En riesgo: lo recurrente cuyo cobro automático va a fallar, más lo que necesita
  // atención aunque el cargo de este mes aún pase. Es lo que puede tumbar la previsión.
  const atRisk = live.filter((sub) => willFail(sub) || needsAttention(sub));

  return {
    currency: businessDashboardFx.currency,
    generatedAtUtc: toIso(NOW),
    month: current,
    revenue,
    averageCents,
    totalCents: revenue.reduce((acc, point) => acc + point.amountCents, 0),
    deltaPct,
    forecast: {
      mrrCents: totalMrr,
      // La previsión ES el recurrente ya contratado, no una recta ajustada a la curva.
      nextMonthCents: totalMrr,
      atRiskCents: atRisk.reduce((acc, sub) => acc + monthlyValueCents(sub), 0),
      atRiskSubscriptions: atRisk.length,
    },
    collection: collection(),
    services: services(subscriptions, totalMrr),
    retention: retention(businessDashboardFx.revenueTrend, readClients().length),
  };
}

/** El mes siguiente al actual, para rotular la previsión. Exportado para el test. */
export function reportsNextMonth(): string {
  return nextMonthKey(monthKey(NOW));
}

export const businessReportsHandlers = [
  // GET business/reports → informe derivado de suscripciones + facturas + clientes.
  http.get(`${API}/business/reports`, () => HttpResponse.json(buildReports())),
];
