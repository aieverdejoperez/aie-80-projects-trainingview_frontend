// Test de MOCKS — business/clients (alta de cliente y coherencia del embudo).
//
// El test hermano de contrato (business-clients.contract.test.ts) valida shapes contra el
// fixture. Este valida la SEMÁNTICA que el handler implementa y que el backend tendrá que
// implementar igual:
//
//  · un cliente creado nace `lead`, SIEMPRE. `activo` es la consecuencia de tener un
//    servicio contratado, no una casilla del formulario: si se pudiera elegir, el embudo
//    contaría un activo que aporta 0 € al MRR y las dos cifras que el coach mira juntas
//    dejarían de cuadrar el primer día;
//  · nace además sin plan, sin LTV y sin renovación —todo eso se deriva de lo que haga—;
//  · un correo repetido da 409: duplicar a una persona parte su historial en dos;
//  · el resumen del embudo se RECALCULA (antes venía escrito a mano en el fixture, así que
//    en cuanto se diera de alta a alguien habría dicho «17» sobre una lista de 18);
//  · y el MRR de este resumen ES el de las suscripciones vivas normalizado a mes, el mismo
//    número que enseñan el Resumen y la ficha del cliente. Tres pantallas, una cifra.
//
// Patrón: server msw/node + imports dinámicos tras fijar la base URL.

import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

// Los tipos de los módulos se traen con `import type * as`, que TypeScript BORRA al
// compilar: no cargan nada en tiempo de ejecución, así que el patrón de importar los
// módulos de verdad más tarde (ya con la base URL fijada) se mantiene intacto.
import type * as SubscriptionsContractNs from '../../../subscriptions/api/contracts/business-subscriptions.contract';
import type * as SubscriptionsMocksNs from '../../../subscriptions/api/mocks/business-subscriptions.handlers';
import type * as BillingLibNs from '../../../subscriptions/lib/subscription-billing';
import type * as ClientsContractNs from '../contracts/business-clients.contract';
import type * as ClientsMocksNs from './business-clients.handlers';

const server = setupServer();

type ClientsContract = typeof ClientsContractNs;
type ClientsMocks = typeof ClientsMocksNs;
type SubscriptionsContract = typeof SubscriptionsContractNs;
type SubscriptionsMocks = typeof SubscriptionsMocksNs;
type BillingLib = typeof BillingLibNs;

let api: ClientsContract;
let mocks: ClientsMocks;
let subsApi: SubscriptionsContract;
let subsMocks: SubscriptionsMocks;
let billing: BillingLib;

beforeAll(async () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = 'http://localhost/api/v1';
  mocks = await import('./business-clients.handlers');
  api = await import('../contracts/business-clients.contract');
  subsMocks = await import('../../../subscriptions/api/mocks/business-subscriptions.handlers');
  subsApi = await import('../../../subscriptions/api/contracts/business-subscriptions.contract');
  billing = await import('../../../subscriptions/lib/subscription-billing');
  server.use(...mocks.businessClientsHandlers, ...subsMocks.businessSubscriptionsHandlers);
  server.listen({ onUnhandledRequest: 'error' });
});

afterEach(() => {
  mocks.resetClientsFixture();
  subsMocks.resetSubscriptionsFixture();
});

afterAll(() => {
  server.close();
  process.env.NEXT_PUBLIC_API_BASE_URL = undefined;
});

describe('business/clients · handlers MSW (spec ejecutable del backend)', () => {
  describe('POST business/clients · en qué estado nace un cliente', () => {
    it('nace LEAD, sin plan, sin LTV y sin renovación', async () => {
      const created = await api.createBusinessClient({
        name: 'Nuria Peris',
        email: 'nuria.peris@ejemplo.com',
        invite: true,
      });

      expect(created.status).toBe('lead');
      expect(created.plan).toBeNull();
      expect(created.planPriceCents).toBeNull();
      expect(created.billingCycle).toBeNull();
      expect(created.renewsOnUtc).toBeNull();
      // Nada de dinero inventado: el valor de un cliente sale de sus facturas.
      expect(created.lifetimeValueCents).toBe(0);
      expect(created.churnRisk).toBe('low');
      expect(() => api.BusinessClientSchema.parse(created)).not.toThrow();
    });

    it('el alta manual y la invitación producen el MISMO estado', async () => {
      const manual = await api.createBusinessClient({
        name: 'Manual Ruiz',
        email: 'manual@ejemplo.com',
        invite: false,
      });
      const invited = await api.createBusinessClient({
        name: 'Invitada Soler',
        email: 'invitada@ejemplo.com',
        invite: true,
      });
      // Lo único que cambia es quién rellena la ficha, no el paso del embudo.
      expect(manual.status).toBe(invited.status);
      expect(manual.status).toBe('lead');
    });

    it('EL CLIENTE SE QUEDA en la cartera y el embudo lo cuenta', async () => {
      const before = await api.getBusinessClients();

      await api.createBusinessClient({
        name: 'Nuria Peris',
        email: 'nuria.peris@ejemplo.com',
        invite: false,
      });

      const after = await api.getBusinessClients();
      expect(after.clients.length).toBe(before.clients.length + 1);
      expect(after.summary.total).toBe(before.summary.total + 1);
      expect(after.summary.lead).toBe(before.summary.lead + 1);
      // Y no se cuela en la cifra que importa: un lead no aporta ingreso recurrente.
      expect(after.summary.mrrCents).toBe(before.summary.mrrCents);
    });

    it('un correo ya en cartera da 409 tipado, no un duplicado', async () => {
      const { clients } = await api.getBusinessClients();
      const existing = clients[0];
      expect(existing).toBeDefined();

      await expect(
        api.createBusinessClient({
          name: 'Otro nombre',
          email: existing?.email ?? '',
          invite: false,
        }),
      ).rejects.toBeInstanceOf(api.ClientEmailTakenError);

      const after = await api.getBusinessClients();
      expect(after.clients.length).toBe(clients.length);
    });

    it('request: un correo con forma inválida lanza antes de salir a la red', () => {
      expect(() =>
        api.CreateClientRequestSchema.parse({
          name: 'X',
          email: 'no-es-correo',
          invite: true,
        }),
      ).toThrow();
    });

    it('request: el alta NO acepta `status` (.strict())', () => {
      // Si esto dejara de lanzar, alguien podría crear un «activo» que no paga nada.
      expect(() =>
        api.CreateClientRequestSchema.parse({
          name: 'X',
          email: 'x@ejemplo.com',
          invite: true,
          status: 'active',
        }),
      ).toThrow();
    });
  });

  describe('GET business/clients · el resumen se deriva, no se guarda', () => {
    it('los recuentos del embudo cuadran con la lista', async () => {
      const { clients, summary } = await api.getBusinessClients();
      expect(summary.total).toBe(clients.length);
      for (const status of api.ClientStatusSchema.options) {
        expect(summary[status]).toBe(clients.filter((c) => c.status === status).length);
      }
    });

    it('EL MRR ES el de las suscripciones vivas normalizado a mes', async () => {
      const { summary } = await api.getBusinessClients();
      const { subscriptions } = await subsApi.getBusinessSubscriptions();
      const expected = subscriptions
        .filter(billing.isLive)
        .reduce((acc, sub) => acc + billing.monthlyValueCents(sub), 0);

      expect(summary.mrrCents).toBe(expected);
    });

    it('pausar una suscripción BAJA el MRR del embudo de clientes', async () => {
      const before = await api.getBusinessClients();
      const { subscriptions } = await subsApi.getBusinessSubscriptions();
      const victim = subscriptions.find((sub) => sub.status === 'active');
      expect(victim).toBeDefined();

      await subsApi.pauseBusinessSubscription(victim?.id ?? '');

      const after = await api.getBusinessClients();
      // La cartera de clientes no puede seguir anunciando un ingreso que ya no existe.
      expect(after.summary.mrrCents).toBe(
        before.summary.mrrCents - billing.monthlyValueCents(victim as never),
      );
    });
  });

  describe('POST business/subscriptions · el primer contrato de un cliente nuevo', () => {
    it('se le puede contratar un servicio a alguien recién dado de alta', async () => {
      const created = await api.createBusinessClient({
        name: 'Nuria Peris',
        email: 'nuria.peris@ejemplo.com',
        invite: false,
      });

      // Antes esto daba 404: el mock buscaba el nombre del cliente en una suscripción
      // previa suya, así que el PRIMER contrato de alguien era imposible.
      const subscription = await subsApi.createBusinessSubscription({
        clientId: created.id,
        serviceId: 'svc_002',
        payment: {
          method: 'direct_debit',
          automatic: true,
          reference: null,
          health: 'ok',
          expiresOn: null,
        },
      });

      expect(subscription.clientId).toBe(created.id);
      expect(subscription.clientName).toBe('Nuria Peris');
      expect(subscription.status).toBe('active');
      expect(() => subsApi.SubscriptionSchema.parse(subscription)).not.toThrow();
    });
  });
});
