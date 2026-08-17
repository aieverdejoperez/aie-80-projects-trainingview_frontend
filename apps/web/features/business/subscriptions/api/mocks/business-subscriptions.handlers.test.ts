// Test de MOCKS + CONTRATO — suscripciones de negocio.
//
// El mock de suscripciones no es un devolvedor de JSON: implementa la SEMÁNTICA que el
// backend tendrá que implementar. Este test es la forma de decir "esto es lo que significa
// cumplir el contrato", y sirve igual de bien para validar el backend real el día que
// exista: son las mismas aserciones contra los mismos endpoints.
//
// Lo que se fija aquí:
//  · el MRR ES la suma de las suscripciones vivas normalizada a mes — no un número aparte;
//  · un plan trimestral aporta un tercio al mes (si no, el MRR daría diente de sierra);
//  · `past_due` SIGUE contando en el MRR (el servicio se presta; lo que falta es el dinero);
//  · pausar BAJA el MRR y BORRA el próximo cargo, en la misma operación;
//  · reanudar no dispara los cobros atrasados de golpe;
//  · las transiciones ilegales dan 409, no un no-op silencioso;
//  · contratar dos veces el mismo servicio al mismo cliente es 409 (sería un doble cobro);
//  · el precio pactado tiene que ser explicable: catálogo − descuento declarado.
//
// Patrón: server msw/node por archivo + imports dinámicos tras fijar la base URL (handlers
// y apiClient la resuelven al cargar el módulo). Igual que
// features/messaging/api/mocks/messaging.handlers.test.ts.

import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

const server = setupServer();

type SubscriptionsContract = typeof import('../contracts/business-subscriptions.contract');
type BillingLib = typeof import('../../lib/subscription-billing');
type SubscriptionsMocks = typeof import('./business-subscriptions.handlers');

let api: SubscriptionsContract;
let billing: BillingLib;
let mocks: SubscriptionsMocks;

beforeAll(async () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = 'http://localhost/api/v1';
  mocks = await import('./business-subscriptions.handlers');
  api = await import('../contracts/business-subscriptions.contract');
  billing = await import('../../lib/subscription-billing');
  server.use(...mocks.businessSubscriptionsHandlers);
  server.listen({ onUnhandledRequest: 'error' });
});

afterEach(() => {
  // Las mutaciones son reales (el mock guarda estado): sin reinicio, un test que pausa
  // dejaría al siguiente mirando un MRR distinto y el fallo aparecería en el test equivocado.
  mocks.resetSubscriptionsFixture();
});

afterAll(() => {
  server.close();
  process.env.NEXT_PUBLIC_API_BASE_URL = undefined;
});

describe('business/subscriptions · handlers MSW (spec ejecutable del backend)', () => {
  describe('GET business/subscriptions', () => {
    it('devuelve una cartera que cumple el contrato', async () => {
      const { subscriptions, summary } = await api.getBusinessSubscriptions();
      expect(subscriptions.length).toBeGreaterThan(0);
      for (const sub of subscriptions) {
        expect(() => api.SubscriptionSchema.parse(sub)).not.toThrow();
      }
      expect(() => api.SubscriptionsSummarySchema.parse(summary)).not.toThrow();
    });

    it('EL MRR ES LA SUMA de las vivas normalizada a mes, no un número aparte', async () => {
      const { subscriptions, summary } = await api.getBusinessSubscriptions();
      const live = subscriptions.filter(billing.isLive);
      const sum = live.reduce((acc, sub) => acc + billing.monthlyValueCents(sub), 0);
      expect(summary.mrrCents).toBe(sum);
      // Y ese MRR es el que la cartera de clientes y el Resumen enseñan: 1.020 €.
      expect(summary.mrrCents).toBe(102_000);
    });

    it('un plan trimestral aporta un tercio al mes, y uno anual un doceavo', async () => {
      const { subscriptions } = await api.getBusinessSubscriptions();
      const quarterly = subscriptions.find((sub) => sub.billingPeriod === 'quarterly');
      const yearly = subscriptions.find((sub) => sub.billingPeriod === 'yearly');
      if (!quarterly || !yearly) throw new Error('fixture sin plan trimestral o anual');

      expect(billing.monthlyValueCents(quarterly)).toBe(Math.round(quarterly.agreedPriceCents / 3));
      expect(billing.monthlyValueCents(yearly)).toBe(Math.round(yearly.agreedPriceCents / 12));
    });

    it('una suscripción IMPAGADA sigue contando en el MRR', async () => {
      const { subscriptions, summary } = await api.getBusinessSubscriptions();
      const pastDue = subscriptions.find((sub) => sub.status === 'past_due');
      if (!pastDue) throw new Error('fixture sin suscripción impagada');

      expect(summary.pastDue).toBeGreaterThan(0);
      const withoutPastDue = subscriptions
        .filter((sub) => sub.status === 'active')
        .reduce((acc, sub) => acc + billing.monthlyValueCents(sub), 0);
      // El MRR es estrictamente mayor que el de sólo-activas: la impagada está dentro.
      expect(summary.mrrCents).toBeGreaterThan(withoutPastDue);
      expect(summary.mrrCents - withoutPastDue).toBe(billing.monthlyValueCents(pastDue));
    });

    it('pausadas y canceladas NO cuentan en el MRR ni tienen próximo cargo', async () => {
      const { subscriptions } = await api.getBusinessSubscriptions();
      const dormant = subscriptions.filter(
        (sub) => sub.status === 'paused' || sub.status === 'canceled',
      );
      expect(dormant.length).toBeGreaterThan(0);
      for (const sub of dormant) {
        expect(sub.nextChargeAtUtc).toBeNull();
        expect(billing.isLive(sub)).toBe(false);
      }
    });

    it('automático + manual reconstruyen el MRR: no hay dinero sin clasificar', async () => {
      const { summary } = await api.getBusinessSubscriptions();
      expect(summary.automaticMrrCents + summary.manualMrrCents).toBe(summary.mrrCents);
    });

    it('el desglose por método cuadra en importe y en número de suscripciones', async () => {
      const { subscriptions, summary } = await api.getBusinessSubscriptions();
      const live = subscriptions.filter(billing.isLive);
      const total = summary.byMethod.reduce((acc, row) => acc + row.monthlyCents, 0);
      const count = summary.byMethod.reduce((acc, row) => acc + row.subscriptions, 0);
      expect(total).toBe(summary.mrrCents);
      expect(count).toBe(live.length);
    });

    it('sólo la domiciliación y la tarjeta se cobran solas', async () => {
      const { subscriptions } = await api.getBusinessSubscriptions();
      for (const sub of subscriptions.filter((s) => s.payment.automatic)) {
        expect(['direct_debit', 'card']).toContain(sub.payment.method);
      }
    });

    it('cuenta como «va a fallar» la tarjeta caducada, NO la que caduca luego', async () => {
      const { subscriptions } = await api.getBusinessSubscriptions();
      const expired = subscriptions.find((sub) => sub.payment.health === 'expired');
      const expiring = subscriptions.find((sub) => sub.payment.health === 'expiring');
      if (!expired || !expiring) throw new Error('fixture sin tarjeta caducada o por caducar');

      expect(billing.willFail(expired)).toBe(true);
      expect(billing.willFail(expiring)).toBe(false);
      // Pero ambas piden atención: una para hoy, la otra para el mes que viene.
      expect(billing.needsAttention(expiring)).toBe(true);
    });

    it('404 en una suscripción que no existe', async () => {
      await expect(api.getBusinessSubscription('sub_no_existe')).rejects.toThrow();
    });
  });

  describe('coherencia con el resto del gestor de negocio', () => {
    it('todo servicio contratado existe en el catálogo (no se vende lo que no está)', async () => {
      const { subscriptions } = await api.getBusinessSubscriptions();
      const catalog = (await import('../../../services/api/mocks/fixtures/business-services.json'))
        .default;
      for (const sub of subscriptions) {
        const service = catalog.services.find((svc) => svc.id === sub.serviceId);
        expect(service, `servicio ${sub.serviceId} fuera del catálogo`).toBeDefined();
        expect(sub.serviceName).toBe(service?.name);
        // Y el precio de catálogo que guarda la suscripción es EL del catálogo.
        expect(sub.listPriceCents).toBe(service?.priceCents);
      }
    });

    it('todo cliente con suscripción viva está activo en la cartera de clientes', async () => {
      const { subscriptions } = await api.getBusinessSubscriptions();
      const clients = (await import('../../../clients/api/mocks/fixtures/business-clients.json'))
        .default;
      const live = subscriptions.filter(billing.isLive);

      for (const sub of live) {
        const client = clients.clients.find((c) => c.id === sub.clientId);
        expect(client, `cliente ${sub.clientId} sin ficha`).toBeDefined();
        expect(client?.status).toBe('active');
        // El precio que enseña la ficha es el PACTADO, no el de catálogo.
        expect(client?.planPriceCents).toBe(sub.agreedPriceCents);
        // Y la fecha de renovación de la ficha es el próximo cargo de la suscripción.
        expect(client?.renewsOnUtc).toBe(sub.nextChargeAtUtc);
      }

      // Un cliente activo, una suscripción viva: sin huérfanos por ningún lado.
      const activeClients = clients.clients.filter((c) => c.status === 'active');
      expect(live).toHaveLength(activeClients.length);
    });

    it('el MRR coincide con el que declara la cartera de clientes', async () => {
      const { summary } = await api.getBusinessSubscriptions();
      const clients = (await import('../../../clients/api/mocks/fixtures/business-clients.json'))
        .default;
      expect(summary.mrrCents).toBe(clients.summary.mrrCents);
    });
  });

  describe('POST /pause — pausar', () => {
    it('baja el MRR exactamente el valor mensual de la pausada y le borra el próximo cargo', async () => {
      const before = await api.getBusinessSubscriptions();
      const target = before.subscriptions.find((sub) => sub.status === 'active');
      if (!target) throw new Error('fixture sin suscripción activa');

      const paused = await api.pauseBusinessSubscription(target.id);
      expect(paused.status).toBe('paused');
      expect(paused.nextChargeAtUtc).toBeNull();

      const after = await api.getBusinessSubscriptions();
      expect(before.summary.mrrCents - after.summary.mrrCents).toBe(
        billing.monthlyValueCents(target),
      );
    });

    it('409 al pausar una que ya está en pausa o cancelada', async () => {
      const { subscriptions } = await api.getBusinessSubscriptions();
      const paused = subscriptions.find((sub) => sub.status === 'paused');
      const canceled = subscriptions.find((sub) => sub.status === 'canceled');
      if (!paused || !canceled) throw new Error('fixture sin pausada o cancelada');

      await expect(api.pauseBusinessSubscription(paused.id)).rejects.toThrow();
      await expect(api.pauseBusinessSubscription(canceled.id)).rejects.toThrow();
    });

    it('404 al pausar una que no existe', async () => {
      await expect(api.pauseBusinessSubscription('sub_no_existe')).rejects.toThrow();
    });
  });

  describe('POST /resume — reanudar', () => {
    it('devuelve la suscripción al MRR con un próximo cargo EN EL FUTURO', async () => {
      const { subscriptions } = await api.getBusinessSubscriptions();
      const paused = subscriptions.find((sub) => sub.status === 'paused');
      if (!paused) throw new Error('fixture sin suscripción en pausa');

      const resumed = await api.resumeBusinessSubscription(paused.id);
      expect(resumed.status).toBe('active');
      expect(resumed.nextChargeAtUtc).not.toBeNull();
      // Lo importante: reanudar NO dispara de golpe los ciclos que estuvo pausada.
      expect(new Date(resumed.nextChargeAtUtc ?? 0).getTime()).toBeGreaterThan(Date.now());

      const after = await api.getBusinessSubscriptions();
      expect(after.summary.mrrCents).toBe(102_000 + billing.monthlyValueCents(paused));
    });

    it('409 al reanudar una que no estaba en pausa', async () => {
      const { subscriptions } = await api.getBusinessSubscriptions();
      const active = subscriptions.find((sub) => sub.status === 'active');
      if (!active) throw new Error('fixture sin suscripción activa');
      await expect(api.resumeBusinessSubscription(active.id)).rejects.toThrow();
    });
  });

  describe('POST /cancel — dar de baja', () => {
    it('no borra el recurso: sigue consultable, en estado canceled y sin próximo cargo', async () => {
      const { subscriptions } = await api.getBusinessSubscriptions();
      const target = subscriptions.find((sub) => sub.status === 'active');
      if (!target) throw new Error('fixture sin suscripción activa');

      const canceled = await api.cancelBusinessSubscription(target.id);
      expect(canceled.status).toBe('canceled');
      expect(canceled.nextChargeAtUtc).toBeNull();

      // Sigue ahí: las facturas emitidas la referencian.
      const again = await api.getBusinessSubscription(target.id);
      expect(again.id).toBe(target.id);
      expect(again.status).toBe('canceled');
    });

    it('409 al cancelar dos veces (no es un no-op silencioso)', async () => {
      const { subscriptions } = await api.getBusinessSubscriptions();
      const target = subscriptions.find((sub) => sub.status === 'active');
      if (!target) throw new Error('fixture sin suscripción activa');

      await api.cancelBusinessSubscription(target.id);
      await expect(api.cancelBusinessSubscription(target.id)).rejects.toThrow();
    });
  });

  describe('POST business/subscriptions — contratar', () => {
    const payment = {
      method: 'direct_debit' as const,
      automatic: true,
      reference: 'ES •••• 0001',
      health: 'ok' as const,
      expiresOn: null,
    };

    it('crea (201) y la nueva suma al MRR desde ese mismo momento', async () => {
      const before = await api.getBusinessSubscriptions();
      const created = await api.createBusinessSubscription({
        clientId: 'cli_001',
        serviceId: 'svc_005',
        payment,
        autoRenew: true,
      });

      expect(created.status).toBe('active');
      expect(created.listPriceCents).toBe(15_000);
      expect(() => api.SubscriptionSchema.parse(created)).not.toThrow();

      const after = await api.getBusinessSubscriptions();
      expect(after.summary.mrrCents).toBe(before.summary.mrrCents + 15_000);
    });

    it('409 al contratar DOS VECES el mismo servicio al mismo cliente (sería doble cobro)', async () => {
      await expect(
        api.createBusinessSubscription({
          clientId: 'cli_001',
          serviceId: 'svc_001',
          payment,
        }),
      ).rejects.toThrow();
    });

    it('404 si el servicio no está en el catálogo', async () => {
      await expect(
        api.createBusinessSubscription({
          clientId: 'cli_001',
          serviceId: 'svc_fantasma',
          payment,
        }),
      ).rejects.toThrow();
    });
  });

  describe('PATCH business/subscriptions/{id}', () => {
    it('cambia el método de cobro y el desglose lo refleja', async () => {
      const { subscriptions } = await api.getBusinessSubscriptions();
      const target = subscriptions.find(
        (sub) => sub.status === 'active' && sub.payment.method === 'transfer',
      );
      if (!target) throw new Error('fixture sin suscripción cobrada por transferencia');

      const updated = await api.updateBusinessSubscription(target.id, {
        payment: {
          method: 'direct_debit',
          automatic: true,
          reference: 'ES •••• 7777',
          health: 'ok',
          expiresOn: null,
        },
      });
      expect(updated.payment.method).toBe('direct_debit');

      const after = await api.getBusinessSubscriptions();
      // El dinero se mueve de la columna «a mano» a la columna «solo», sin cambiar el total.
      expect(after.summary.mrrCents).toBe(102_000);
      expect(after.summary.automaticMrrCents).toBeGreaterThan(0);
    });

    it('409 al editar una cancelada (un contrato terminado no se edita)', async () => {
      const { subscriptions } = await api.getBusinessSubscriptions();
      const canceled = subscriptions.find((sub) => sub.status === 'canceled');
      if (!canceled) throw new Error('fixture sin suscripción cancelada');
      await expect(
        api.updateBusinessSubscription(canceled.id, { autoRenew: false }),
      ).rejects.toThrow();
    });
  });

  describe('reglas del contrato que el schema hace cumplir en la frontera', () => {
    it('un precio POR DEBAJO del catálogo sin descuento declarado NO parsea', async () => {
      const { subscriptions } = await api.getBusinessSubscriptions();
      const base = subscriptions[0];
      if (!base) throw new Error('cartera vacía');
      expect(() =>
        api.SubscriptionSchema.parse({
          ...base,
          agreedPriceCents: base.listPriceCents - 1,
        }),
      ).toThrow();
    });

    it('el descuento declarado tiene que EXPLICAR el precio pactado', async () => {
      const { subscriptions } = await api.getBusinessSubscriptions();
      const discounted = subscriptions.find((sub) => sub.discount !== null);
      if (!discounted) throw new Error('fixture sin descuento');

      // El fixture cuadra…
      expect(() => api.SubscriptionSchema.parse(discounted)).not.toThrow();
      // …y un precio que no sale de ese descuento, no.
      expect(() =>
        api.SubscriptionSchema.parse({ ...discounted, agreedPriceCents: 100 }),
      ).toThrow();
    });

    it('una transferencia no puede ser automática: no hay mandato que ejecutar', async () => {
      expect(() =>
        api.SubscriptionPaymentSchema.parse({
          method: 'transfer',
          automatic: true,
          reference: null,
          health: 'ok',
          expiresOn: null,
        }),
      ).toThrow();
    });

    it('una domiciliación no caduca y una tarjeta no se devuelve', async () => {
      expect(() =>
        api.SubscriptionPaymentSchema.parse({
          method: 'direct_debit',
          automatic: true,
          reference: 'ES •••• 1',
          health: 'expired',
          expiresOn: '2026-01',
        }),
      ).toThrow();
      expect(() =>
        api.SubscriptionPaymentSchema.parse({
          method: 'card',
          automatic: true,
          reference: 'VISA •••• 1',
          health: 'returned',
          expiresOn: '2030-01',
        }),
      ).toThrow();
    });

    it('«otra forma de pago» no es un acuerdo: `other` no es método de suscripción', () => {
      expect(api.SubscriptionPaymentMethodSchema.options).toEqual([
        'transfer',
        'card',
        'direct_debit',
        'cash',
      ]);
    });

    it('strict: una clave extra en la respuesta lanza', async () => {
      const response = await api.getBusinessSubscriptions();
      expect(() => api.SubscriptionsResponseSchema.parse({ ...response, __extra: 1 })).toThrow();
    });
  });
});
