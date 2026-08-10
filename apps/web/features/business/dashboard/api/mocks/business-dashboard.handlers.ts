// MSW handlers — BUSINESS / resumen (la caja del mes + reclamación de cobros).
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️ El AppApi NO expone hoy business/*. Estos handlers son
// la spec ejecutable que permite desarrollar el Resumen sin backend.
// Contrato: features/business/dashboard/api/contracts/business-dashboard.contract.ts.
//
// POR QUÉ ESTE HANDLER **DERIVA** EN VEZ DE DEVOLVER UN JSON
//
// La versión anterior servía un fixture plano con el MRR, el pendiente y las renovaciones
// escritos a mano. El resultado era inevitable: el Resumen decía 11 clientes activos y un
// MRR de 1.020 €, la cartera de clientes decía otra cosa, y las renovaciones que anunciaba
// no eran las fechas que tenían las suscripciones. Un panel de dinero que se contradice
// consigo mismo no es un panel, es una maqueta.
//
// Aquí el pulso se CALCULA a partir de las mismas fuentes que ven las demás pantallas:
//   · suscripciones → MRR, clientes activos, cargos que vienen, medios de pago rotos;
//   · facturas      → pendiente de cobro, vencido, cobros que se pueden reclamar.
// Así es imposible que el Resumen y Facturación digan cosas distintas: si divergieran, sería
// porque el cálculo está mal, no porque un fixture se quedó viejo. El backend real tendrá
// que hacer exactamente esto.
//
// El fixture propio (business-dashboard.json) guarda sólo lo que NO es derivable: la serie
// histórica, el registro de actividad, las sesiones de la semana y los acuses de
// reclamación.

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import invoicesFx from '../../../billing/api/mocks/fixtures/business-invoices.json';
// La cartera se lee del ALMACÉN y no del JSON: si el coach da de alta a alguien en prueba,
// el contador de pruebas abiertas del Resumen tiene que moverse con él.
import { readClients } from '../../../clients/api/mocks/clients-store';
import type {
  Subscription,
  SubscriptionPaymentMethod,
} from '../../../subscriptions/api/contracts/business-subscriptions.contract';
import { readSubscriptionsFixture } from '../../../subscriptions/api/mocks/business-subscriptions.handlers';
import {
  breakdownByMethod,
  daysBetween,
  isLive,
  monthKey,
  monthlyValueCents,
  mrrCents,
  needsAttention,
  willFail,
} from '../../../subscriptions/lib/subscription-billing';
import type {
  BusinessDashboard,
  PaymentIssue,
  PaymentIssueKind,
  UpcomingCharge,
} from '../contracts/business-dashboard.contract';
import businessDashboardFx from './fixtures/business-dashboard.json';

const API = getApiBaseUrl();

/**
 * «Hoy» del mock. Se ancla al reloj de la fixture y NO al reloj real: la serie histórica, las
 * fechas de cargo y las facturas están escritas alrededor del 7 de agosto de 2026, así que
 * usar `new Date()` haría que la pantalla envejeciera sola —dentro de un mes no habría ni un
 * cargo próximo y el panel saldría vacío en las capturas y en los tests.
 */
const NOW = new Date(businessDashboardFx.generatedAtUtc);

/** Ventana de «lo que viene»: un mes por delante. Más allá deja de ser una tarea. */
const UPCOMING_WINDOW_DAYS = 30;

/** Los cobros vencidos ya reclamados alguna vez, por id de factura. */
const REMINDED: Record<string, string | undefined> = businessDashboardFx.remindedAt;

/** Reclamaciones registradas durante esta sesión (el POST las añade). */
const remindedNow = new Map<string, string>();

function toIso(date: Date): string {
  return date.toISOString().replace('.000Z', '+00:00');
}

// ─── Derivaciones ──────────────────────────────────────────────────────────

/** Facturas emitidas y sin cobrar (incluye vencidas): el pendiente real de la cartera. */
function outstandingInvoices() {
  return invoicesFx.invoices.filter(
    (invoice) => invoice.status === 'sent' || invoice.status === 'overdue',
  );
}

/**
 * Cobros vencidos, derivados de las facturas en estado `overdue`. Ordenados del más antiguo
 * al más reciente porque una deuda de 33 días pesa más que una de 7.
 */
function overduePayments() {
  return invoicesFx.invoices
    .filter((invoice) => invoice.status === 'overdue')
    .map((invoice) => ({
      id: invoice.id,
      clientId: invoice.clientId,
      clientName: invoice.clientName,
      invoiceRef: invoice.reference,
      amountCents: invoice.amountCents,
      dueDateUtc: invoice.dueAtUtc,
      daysOverdue: Math.max(0, daysBetween(invoice.dueAtUtc, toIso(NOW))),
      remindedAtUtc: remindedNow.get(invoice.id) ?? REMINDED[invoice.id] ?? null,
    }))
    .sort((a, b) => b.daysOverdue - a.daysOverdue);
}

/** Cargos que vienen dentro de la ventana, con nombre, importe y método. */
function upcomingCharges(subscriptions: Subscription[]): UpcomingCharge[] {
  return subscriptions
    .filter((sub) => isLive(sub) && sub.nextChargeAtUtc !== null)
    .map((sub) => {
      const chargeOnUtc = sub.nextChargeAtUtc as string;
      return {
        subscriptionId: sub.id,
        clientId: sub.clientId,
        clientName: sub.clientName,
        serviceName: sub.serviceName,
        amountCents: sub.agreedPriceCents,
        chargeOnUtc,
        daysUntil: daysBetween(toIso(NOW), chargeOnUtc),
        method: sub.payment.method,
        automatic: sub.payment.automatic,
        paymentHealth: sub.payment.health,
        willFail: willFail(sub),
        pastDue: sub.status === 'past_due',
      };
    })
    .filter((charge) => charge.daysUntil >= 0 && charge.daysUntil <= UPCOMING_WINDOW_DAYS)
    .sort((a, b) => a.daysUntil - b.daysUntil);
}

/** Traducción salud-del-medio → tipo de incidencia. `ok` no genera incidencia. */
const ISSUE_BY_HEALTH: Record<string, PaymentIssueKind | null> = {
  ok: null,
  returned: 'returned_debit',
  expired: 'card_expired',
  expiring: 'card_expiring',
  missing: 'missing_method',
};

/**
 * Medios de pago rotos. Se ordenan por GRAVEDAD, no por fecha: lo que ya ha fallado va antes
 * que lo que fallará el mes que viene, porque son dos tareas de urgencia distinta.
 */
const ISSUE_SEVERITY: Record<PaymentIssueKind, number> = {
  returned_debit: 0,
  card_expired: 1,
  missing_method: 2,
  card_expiring: 3,
};

function paymentIssues(subscriptions: Subscription[]): PaymentIssue[] {
  return subscriptions
    .filter((sub) => sub.status !== 'canceled' && needsAttention(sub))
    .map((sub) => {
      const kind = ISSUE_BY_HEALTH[sub.payment.health];
      if (kind === null || kind === undefined) return null;
      return {
        id: `iss_${sub.id}`,
        subscriptionId: sub.id,
        clientId: sub.clientId,
        clientName: sub.clientName,
        kind,
        amountCents: sub.agreedPriceCents,
        // La fecha de una incidencia de tarjeta es su caducidad (pasada si ya caducó,
        // futura si está por caducar); la de una domiciliación devuelta, el momento en que
        // la suscripción cambió de estado por el rebote.
        atUtc:
          sub.payment.expiresOn !== null && kind !== 'returned_debit'
            ? `${sub.payment.expiresOn}-01T00:00:00+00:00`
            : sub.statusSinceUtc,
        detail: sub.payment.reference,
      } satisfies PaymentIssue;
    })
    .filter((issue): issue is PaymentIssue => issue !== null)
    .sort((a, b) => ISSUE_SEVERITY[a.kind] - ISSUE_SEVERITY[b.kind]);
}

/**
 * La caja del mes.
 *
 * `expected` = todos los cargos de suscripción con fecha DENTRO del mes en curso —los que ya
 * pasaron y los que faltan—, para que la previsión no cambie de significado a mitad de mes.
 * `collected` son los que ya pasaron y no arrastran impago; `scheduled`, los que faltan. La
 * identidad `expected = collected + scheduled` la comprueba el schema.
 */
function collections(subscriptions: Subscription[]) {
  const currentMonth = monthKey(NOW);
  const live = subscriptions.filter(isLive);

  let collectedCents = 0;
  let scheduledCents = 0;

  for (const sub of live) {
    // Cargo del mes ya emitido (el último, si cayó en este mes).
    if (sub.lastChargeAtUtc !== null && monthKey(sub.lastChargeAtUtc) === currentMonth) {
      // Si la suscripción está impagada, ese cargo NO ha entrado: cuenta como pendiente.
      if (sub.status === 'past_due') scheduledCents += sub.agreedPriceCents;
      else collectedCents += sub.agreedPriceCents;
    }
    // Cargo del mes todavía por emitir.
    if (sub.nextChargeAtUtc !== null && monthKey(sub.nextChargeAtUtc) === currentMonth) {
      scheduledCents += sub.agreedPriceCents;
    }
  }

  const pending = outstandingInvoices();
  const overdue = overduePayments();
  const automatic = live.filter((sub) => sub.payment.automatic);
  const manual = live.filter((sub) => !sub.payment.automatic);

  return {
    expectedCents: collectedCents + scheduledCents,
    collectedCents,
    scheduledCents,
    outstandingCents: pending.reduce((acc, invoice) => acc + invoice.amountCents, 0),
    outstandingInvoices: pending.length,
    overdueCents: overdue.reduce((acc, payment) => acc + payment.amountCents, 0),
    upcoming: upcomingCharges(subscriptions),
    issues: paymentIssues(subscriptions),
    byMethod: breakdownByMethod(subscriptions) as {
      method: SubscriptionPaymentMethod;
      subscriptions: number;
      monthlyCents: number;
      automatic: number;
    }[],
    automaticMrrCents: automatic.reduce((acc, sub) => acc + monthlyValueCents(sub), 0),
    manualMrrCents: manual.reduce((acc, sub) => acc + monthlyValueCents(sub), 0),
  };
}

/**
 * La serie de 12 meses. Los 11 cerrados vienen del histórico; el mes en curso NO se copia del
 * fixture: es la previsión que acaba de calcularse, marcada `partial` para que el gráfico la
 * pinte como lo que es —una estimación— y no como un mes que ha ido peor.
 */
function revenueTrend(expectedCents: number) {
  const currentMonth = monthKey(NOW);
  return businessDashboardFx.revenueTrend.map((point) => ({
    ...point,
    partial: point.month === currentMonth,
    amountCents: point.month === currentMonth ? expectedCents : point.amountCents,
  }));
}

function buildDashboard(): BusinessDashboard {
  const subscriptions = readSubscriptionsFixture();
  const live = subscriptions.filter(isLive);
  const currentMonth = monthKey(NOW);
  const box = collections(subscriptions);

  return {
    currency: businessDashboardFx.currency,
    month: currentMonth,
    generatedAtUtc: toIso(NOW),
    // Clientes DISTINTOS con suscripción viva: dos planes de la misma persona son un cliente.
    activeClients: new Set(live.map((sub) => sub.clientId)).size,
    sessionsThisWeek: businessDashboardFx.sessionsThisWeek,
    recurringRevenue: {
      currentCents: mrrCents(subscriptions),
      previousCents: businessDashboardFx.previousMrrCents,
      activeSubscriptions: live.length,
    },
    clientFlow: {
      // Altas y bajas del mes salen de las propias suscripciones, no de un contador aparte.
      newThisMonth: subscriptions.filter((sub) => monthKey(sub.startedAtUtc) === currentMonth)
        .length,
      churnedThisMonth: subscriptions.filter(
        (sub) => sub.status === 'canceled' && monthKey(sub.statusSinceUtc) === currentMonth,
      ).length,
      trialsOpen: readClients().filter((client) => client.status === 'trial').length,
    },
    collections: box,
    overduePayments: overduePayments(),
    recentActivity: businessDashboardFx.recentActivity as BusinessDashboard['recentActivity'],
    revenueTrend: revenueTrend(box.expectedCents),
  };
}

export const businessDashboardHandlers = [
  // GET business/dashboard → pulso derivado de suscripciones + facturas.
  http.get(`${API}/business/dashboard`, () => HttpResponse.json(buildDashboard())),

  // POST business/payments/:paymentId/reminder → acuse de la reclamación.
  // 404 si el cobro no está entre los vencidos: reclamar algo que no existe (o que ya está
  // cobrado) es un error del cliente, no un no-op silencioso.
  http.post(`${API}/business/payments/:paymentId/reminder`, ({ params }) => {
    const paymentId = String(params.paymentId);
    const payment = overduePayments().find((item) => item.id === paymentId);
    if (!payment) {
      return HttpResponse.json({ message: 'Payment not found' }, { status: 404 });
    }
    const remindedAtUtc = toIso(new Date());
    remindedNow.set(paymentId, remindedAtUtc);
    return HttpResponse.json({ paymentId, remindedAtUtc });
  }),
];
