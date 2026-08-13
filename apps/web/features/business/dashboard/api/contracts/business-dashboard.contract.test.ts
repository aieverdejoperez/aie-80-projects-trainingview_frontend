// Test de CONTRATO — business/dashboard (la caja del mes).
//
// El Resumen ya no sirve un fixture: lo DERIVA de las suscripciones y las facturas. Por eso
// este test no parsea un JSON, sino la respuesta que construye el handler — que es lo que
// verá el navegador. Lo que se fija:
//
//  · el response parsea el schema (incluidas las identidades del `superRefine`);
//  · el MRR ES la suma de las suscripciones vivas normalizada a mes;
//  · previsto = cobrado + programado, y vencido ⊆ pendiente;
//  · el total vencido coincide con la lista de cobros vencidos que se pinta debajo;
//  · lo pendiente coincide con las facturas emitidas y sin cobrar de Facturación;
//  · los cargos que vienen salen ordenados y con su método;
//  · el mes en curso viene marcado `partial` (es una previsión, no un mes flojo).

import { setupServer } from 'msw/node';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const server = setupServer();

type DashboardContract = typeof import('./business-dashboard.contract');
type BillingLib = typeof import('../../../subscriptions/lib/subscription-billing');

let api: DashboardContract;
let billing: BillingLib;
let dashboard: Awaited<ReturnType<DashboardContract['getBusinessDashboard']>>;

beforeAll(async () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = 'http://localhost/api/v1';
  const { businessDashboardHandlers } = await import('../mocks/business-dashboard.handlers');
  const { businessSubscriptionsHandlers } = await import(
    '../../../subscriptions/api/mocks/business-subscriptions.handlers'
  );
  api = await import('./business-dashboard.contract');
  billing = await import('../../../subscriptions/lib/subscription-billing');
  server.use(...businessDashboardHandlers, ...businessSubscriptionsHandlers);
  server.listen({ onUnhandledRequest: 'error' });

  dashboard = await api.getBusinessDashboard();
});

afterAll(() => {
  server.close();
  process.env.NEXT_PUBLIC_API_BASE_URL = undefined;
});

describe('contrato business/dashboard', () => {
  it('golden: la respuesta del handler parsea BusinessDashboardSchema sin lanzar', () => {
    expect(() => api.BusinessDashboardSchema.parse(dashboard)).not.toThrow();
  });

  it('strict: una clave extra en la respuesta lanza', () => {
    expect(() => api.BusinessDashboardSchema.parse({ ...dashboard, __extra: 1 })).toThrow();
  });

  // ─── El pulso no se teclea: se calcula ───────────────────────────────────

  it('el MRR es la suma de las suscripciones vivas normalizada a mes', async () => {
    const { getBusinessSubscriptions } = await import(
      '../../../subscriptions/api/contracts/business-subscriptions.contract'
    );
    const { subscriptions } = await getBusinessSubscriptions();

    expect(dashboard.recurringRevenue.currentCents).toBe(billing.mrrCents(subscriptions));
    expect(dashboard.recurringRevenue.activeSubscriptions).toBe(
      subscriptions.filter(billing.isLive).length,
    );
    // Y los clientes activos son los clientes DISTINTOS con suscripción viva.
    expect(dashboard.activeClients).toBe(
      new Set(subscriptions.filter(billing.isLive).map((sub) => sub.clientId)).size,
    );
  });

  it('la caja cuadra: previsto = cobrado + programado', () => {
    const { expectedCents, collectedCents, scheduledCents } = dashboard.collections;
    expect(collectedCents + scheduledCents).toBe(expectedCents);
    expect(expectedCents).toBeGreaterThan(0);
  });

  it('lo vencido es un subconjunto de lo pendiente, y coincide con la lista que se pinta', () => {
    const { overdueCents, outstandingCents } = dashboard.collections;
    expect(overdueCents).toBeLessThanOrEqual(outstandingCents);
    expect(dashboard.overduePayments.reduce((acc, p) => acc + p.amountCents, 0)).toBe(overdueCents);
  });

  it('lo pendiente es exactamente lo que Facturación considera emitido y sin cobrar', async () => {
    const invoices = (await import('../../../billing/api/mocks/fixtures/business-invoices.json'))
      .default;
    const pending = invoices.invoices.filter(
      (invoice) => invoice.status === 'sent' || invoice.status === 'overdue',
    );
    expect(dashboard.collections.outstandingInvoices).toBe(pending.length);
    expect(dashboard.collections.outstandingCents).toBe(
      pending.reduce((acc, invoice) => acc + invoice.amountCents, 0),
    );
  });

  it('automático + manual reconstruyen el MRR: no hay dinero sin clasificar', () => {
    const { automaticMrrCents, manualMrrCents, byMethod } = dashboard.collections;
    expect(automaticMrrCents + manualMrrCents).toBe(dashboard.recurringRevenue.currentCents);
    expect(byMethod.reduce((acc, row) => acc + row.monthlyCents, 0)).toBe(
      dashboard.recurringRevenue.currentCents,
    );
  });

  // ─── Lo que hay que hacer hoy ────────────────────────────────────────────

  it('los cargos que vienen salen del más próximo al más lejano y dentro de la ventana', () => {
    const { upcoming } = dashboard.collections;
    expect(upcoming.length).toBeGreaterThan(0);
    const days = upcoming.map((charge) => charge.daysUntil);
    expect([...days].sort((a, b) => a - b)).toEqual(days);
    for (const charge of upcoming) {
      expect(charge.daysUntil).toBeGreaterThanOrEqual(0);
      expect(charge.daysUntil).toBeLessThanOrEqual(30);
      expect(() => api.UpcomingChargeSchema.parse(charge)).not.toThrow();
    }
  });

  it('un cargo con la tarjeta caducada viene marcado como que VA A FALLAR', () => {
    const doomed = dashboard.collections.upcoming.filter((charge) => charge.willFail);
    expect(doomed.length).toBeGreaterThan(0);
    for (const charge of doomed) {
      expect(charge.automatic).toBe(true);
      expect(['expired', 'missing']).toContain(charge.paymentHealth);
    }
    // Y una tarjeta que caduca DESPUÉS del próximo cargo no se marca: ese cargo sí entra.
    const expiring = dashboard.collections.upcoming.filter(
      (charge) => charge.paymentHealth === 'expiring',
    );
    for (const charge of expiring) expect(charge.willFail).toBe(false);
  });

  it('un cobro manual nunca se anuncia como automático (o el coach no iría a por él)', () => {
    for (const charge of dashboard.collections.upcoming) {
      if (charge.automatic) expect(['direct_debit', 'card']).toContain(charge.method);
    }
  });

  it('las incidencias de cobro vienen de la más grave a la menos', () => {
    const severity = ['returned_debit', 'card_expired', 'missing_method', 'card_expiring'];
    const ranks = dashboard.collections.issues.map((issue) => severity.indexOf(issue.kind));
    expect(dashboard.collections.issues.length).toBeGreaterThan(0);
    expect([...ranks].sort((a, b) => a - b)).toEqual(ranks);
    for (const issue of dashboard.collections.issues) {
      expect(() => api.PaymentIssueSchema.parse(issue)).not.toThrow();
    }
  });

  it('los cobros vencidos vienen del más antiguo al más reciente', () => {
    const days = dashboard.overduePayments.map((p) => p.daysOverdue);
    expect(days.length).toBeGreaterThan(0);
    expect([...days].sort((a, b) => b - a)).toEqual(days);
  });

  // ─── La serie ────────────────────────────────────────────────────────────

  it('el mes en curso viene marcado `partial`, y sólo él', () => {
    const partials = dashboard.revenueTrend.filter((point) => point.partial);
    expect(partials).toHaveLength(1);
    expect(partials[0]?.month).toBe(dashboard.month);
  });

  it('la barra del mes en curso ES la previsión de la caja, no un dato inventado', () => {
    const current = dashboard.revenueTrend.find((point) => point.month === dashboard.month);
    expect(current?.amountCents).toBe(dashboard.collections.expectedCents);
  });

  it('la serie viene en orden cronológico ascendente', () => {
    const months = dashboard.revenueTrend.map((point) => point.month);
    expect([...months].sort()).toEqual(months);
  });

  it('strict: un punto de tendencia con mes mal formado lanza', () => {
    expect(() =>
      api.RevenueTrendPointSchema.parse({
        month: '2026-1',
        amountCents: 1000,
        partial: false,
        newClients: 0,
        churnedClients: 0,
      }),
    ).toThrow();
  });

  it('strict: un evento de actividad con kind desconocido lanza', () => {
    const item = dashboard.recentActivity[0];
    expect(() => api.ActivityItemSchema.parse({ ...item, kind: 'refund' })).toThrow();
  });

  // ─── Las identidades que el schema hace cumplir en la frontera ───────────

  it('una caja que no cuadra NO parsea (el front rechaza el descuadre, no lo pinta)', () => {
    expect(() =>
      api.CollectionsSchema.parse({
        ...dashboard.collections,
        collectedCents: 1,
      }),
    ).toThrow();
  });

  it('un total vencido que no coincide con la lista NO parsea', () => {
    expect(() =>
      api.BusinessDashboardSchema.parse({
        ...dashboard,
        collections: {
          ...dashboard.collections,
          overdueCents: 1,
          outstandingCents: 999_999,
        },
      }),
    ).toThrow();
  });

  // ─── Reclamación ─────────────────────────────────────────────────────────

  it('reclamar un cobro vencido devuelve el acuse; reclamar uno inexistente lanza', async () => {
    const first = dashboard.overduePayments[0];
    if (!first) throw new Error('sin cobros vencidos que reclamar');

    const ack = await api.remindOverduePayment(first.id);
    expect(ack.paymentId).toBe(first.id);
    expect(() => api.RemindPaymentResponseSchema.parse(ack)).not.toThrow();

    await expect(api.remindOverduePayment('inv_no_existe')).rejects.toThrow();
  });
});
