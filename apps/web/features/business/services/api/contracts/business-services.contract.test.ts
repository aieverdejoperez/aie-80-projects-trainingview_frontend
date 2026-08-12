// Test de CONTRATO + MOCKS — business/services (catálogo del coach).
//
// El mock de servicios dejó de ser un devolvedor de JSON: IMPLEMENTA la semántica que el
// backend tendrá que implementar. Este test es la forma de decir «esto es lo que significa
// cumplir el contrato», y las mismas aserciones valdrán contra el backend real el día que
// exista.
//
// Lo que se fija aquí:
//  · `liveSubscriptions` SE DERIVA de la cartera de suscripciones, no se guarda en el
//    fixture —si se guardara, el catálogo diría «11 dentro» de algo que ya no vende nada;
//  · crear un servicio lo DEJA en el catálogo (el POST antiguo devolvía un eco y el
//    servicio se evaporaba en la siguiente petición);
//  · GRANDFATHERING: cambiar el precio de catálogo NO cambia lo que paga quien ya lo tiene
//    contratado. Es la regla con dinero de por medio, y por eso tiene su propio test;
//  · BORRAR un servicio con suscripciones da 409 con sus recuentos, no un 204 silencioso:
//    las facturas emitidas lo referencian. Sólo se borra lo que nunca se vendió;
//  · archivar (`active: false`) sí funciona siempre: es la salida honesta a «ya no vendo
//    esto» sin romperle el contrato a nadie.
//
// Patrón: server msw/node + imports dinámicos tras fijar la base URL (handlers y apiClient
// la resuelven al cargar el módulo). Igual que business-subscriptions.handlers.test.ts.

import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import type * as SubscriptionsContractNs from '../../../subscriptions/api/contracts/business-subscriptions.contract';
import type * as SubscriptionsMocksNs from '../../../subscriptions/api/mocks/business-subscriptions.handlers';
import type * as ServicesMocksNs from '../mocks/business-services.handlers';
// Los tipos de los módulos se traen con `import type * as`, que TypeScript BORRA al
// compilar: no cargan nada en tiempo de ejecución, así que el patrón de importar los
// módulos de verdad más tarde (ya con la base URL fijada) se mantiene intacto.
import type * as ServicesContractNs from './business-services.contract';

const server = setupServer();

type ServicesContract = typeof ServicesContractNs;
type ServicesMocks = typeof ServicesMocksNs;
type SubscriptionsContract = typeof SubscriptionsContractNs;
type SubscriptionsMocks = typeof SubscriptionsMocksNs;

let api: ServicesContract;
let mocks: ServicesMocks;
let subsApi: SubscriptionsContract;
let subsMocks: SubscriptionsMocks;

beforeAll(async () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = 'http://localhost/api/v1';
  mocks = await import('../mocks/business-services.handlers');
  api = await import('./business-services.contract');
  subsMocks = await import('../../../subscriptions/api/mocks/business-subscriptions.handlers');
  subsApi = await import('../../../subscriptions/api/contracts/business-subscriptions.contract');
  // Los dos juegos de handlers: el catálogo deriva su recuento de la cartera, así que sin
  // las suscripciones montadas no se podría comprobar lo único que importa aquí.
  server.use(...mocks.businessServicesHandlers, ...subsMocks.businessSubscriptionsHandlers);
  server.listen({ onUnhandledRequest: 'error' });
});

afterEach(() => {
  // Las mutaciones son reales (el mock guarda estado): sin reinicio, el test que crea un
  // servicio dejaría al siguiente contando uno de más y el fallo saldría en el sitio
  // equivocado.
  mocks.resetServicesFixture();
  subsMocks.resetSubscriptionsFixture();
});

afterAll(() => {
  server.close();
  process.env.NEXT_PUBLIC_API_BASE_URL = undefined;
});

/** Servicio del fixture que NUNCA se ha vendido: el único borrable de verdad. */
const NEVER_SOLD_ID = 'svc_004';
/** Servicio del fixture con suscripciones vivas y también canceladas. */
const CONTRACTED_ID = 'svc_002';

describe('business/services · handlers MSW (spec ejecutable del backend)', () => {
  describe('GET business/services', () => {
    it('devuelve un catálogo que cumple el contrato', async () => {
      const { services } = await api.getBusinessServices();
      expect(services.length).toBeGreaterThan(0);
      for (const service of services) {
        expect(() => api.BusinessServiceSchema.parse(service)).not.toThrow();
      }
    });

    it('`liveSubscriptions` ES el recuento de la cartera, no un número aparte', async () => {
      const { services } = await api.getBusinessServices();
      const { subscriptions } = await subsApi.getBusinessSubscriptions();

      for (const service of services) {
        const live = subscriptions.filter(
          (sub) =>
            sub.serviceId === service.id && (sub.status === 'active' || sub.status === 'past_due'),
        ).length;
        expect(service.liveSubscriptions).toBe(live);
      }
    });

    it('cancelar una suscripción BAJA el recuento del servicio en la petición siguiente', async () => {
      const before = (await api.getBusinessServices()).services.find(
        (service) => service.id === CONTRACTED_ID,
      );
      const { subscriptions } = await subsApi.getBusinessSubscriptions();
      const victim = subscriptions.find(
        (sub) => sub.serviceId === CONTRACTED_ID && sub.status === 'active',
      );
      expect(victim).toBeDefined();

      await subsApi.cancelBusinessSubscription(victim?.id ?? '');

      const after = (await api.getBusinessServices()).services.find(
        (service) => service.id === CONTRACTED_ID,
      );
      expect(after?.liveSubscriptions).toBe((before?.liveSubscriptions ?? 0) - 1);
    });

    it('strict: una clave extra en un servicio lanza', async () => {
      const { services } = await api.getBusinessServices();
      expect(() => api.BusinessServiceSchema.parse({ ...services[0], __extra: 1 })).toThrow();
    });
  });

  describe('POST business/services', () => {
    it('crea el servicio Y LO DEJA en el catálogo', async () => {
      const before = (await api.getBusinessServices()).services.length;

      const created = await api.createBusinessService({
        name: 'Plan Invierno 8 semanas',
        description: 'Bloque de fuerza y base aeróbica.',
        priceCents: 12000,
        currency: 'EUR',
        billingPeriod: 'quarterly',
        active: true,
        capacity: 8,
      });

      expect(created.name).toBe('Plan Invierno 8 semanas');
      expect(created.priceCents).toBe(12000);
      expect(created.capacity).toBe(8);
      // Nace sin nadie dentro: un servicio recién creado no puede tener cartera.
      expect(created.liveSubscriptions).toBe(0);

      const { services } = await api.getBusinessServices();
      expect(services.length).toBe(before + 1);
      expect(services.some((service) => service.id === created.id)).toBe(true);
    });

    it('un servicio sin tope de plazas guarda capacity = null', async () => {
      const created = await api.createBusinessService({
        name: 'Asesoría suelta',
        description: 'Una sesión de consulta.',
        priceCents: 5000,
        currency: 'EUR',
        billingPeriod: 'one_time',
        active: false,
        capacity: null,
      });
      expect(created.capacity).toBeNull();
      expect(created.active).toBe(false);
    });

    it('request: CreateServiceRequest sin name lanza antes de salir a la red', () => {
      expect(() =>
        api.CreateServiceRequestSchema.parse({
          description: 'falta name',
          priceCents: 4900,
          currency: 'EUR',
          billingPeriod: 'monthly',
          active: true,
          capacity: null,
        }),
      ).toThrow();
    });

    it('request: currency de longitud inválida lanza', () => {
      expect(() =>
        api.CreateServiceRequestSchema.parse({
          name: 'Plan 5k',
          description: 'x',
          priceCents: 4900,
          currency: 'EURO',
          billingPeriod: 'monthly',
          active: true,
          capacity: null,
        }),
      ).toThrow();
    });
  });

  describe('PATCH business/services/{id} · el precio y quien ya paga', () => {
    it('cambiar el precio de catálogo NO cambia lo que pagan las suscripciones vivas', async () => {
      const before = await subsApi.getBusinessSubscriptions();
      const agreedBefore = before.subscriptions
        .filter((sub) => sub.serviceId === CONTRACTED_ID)
        .map((sub) => `${sub.id}:${sub.agreedPriceCents}`);
      const mrrBefore = before.summary.mrrCents;

      const updated = await api.updateBusinessService(CONTRACTED_ID, {
        priceCents: 11000,
      });
      expect(updated.priceCents).toBe(11000);

      const after = await subsApi.getBusinessSubscriptions();
      const agreedAfter = after.subscriptions
        .filter((sub) => sub.serviceId === CONTRACTED_ID)
        .map((sub) => `${sub.id}:${sub.agreedPriceCents}`);

      // Ni un céntimo se ha movido en los contratos vivos: eso es el grandfathering.
      expect(agreedAfter).toEqual(agreedBefore);
      // Y por tanto el MRR del Resumen tampoco salta solo.
      expect(after.summary.mrrCents).toBe(mrrBefore);
    });

    it('`applyPriceToExisting` viaja en el request y no ensucia el recurso', async () => {
      const updated = await api.updateBusinessService(CONTRACTED_ID, {
        priceCents: 10500,
        applyPriceToExisting: true,
      });
      // El servicio devuelto es un BusinessService limpio: la instrucción no es un campo.
      expect(() => api.BusinessServiceSchema.parse(updated)).not.toThrow();
      expect(updated).not.toHaveProperty('applyPriceToExisting');
    });

    it('archivar es un PATCH de `active` y no toca a nadie', async () => {
      const before = await subsApi.getBusinessSubscriptions();
      const archived = await api.updateBusinessService(CONTRACTED_ID, {
        active: false,
      });

      expect(archived.active).toBe(false);
      // Sigue teniendo su gente dentro: archivar corta las altas nuevas, no los contratos.
      expect(archived.liveSubscriptions).toBeGreaterThan(0);
      const after = await subsApi.getBusinessSubscriptions();
      expect(after.summary.mrrCents).toBe(before.summary.mrrCents);
    });

    it('request: UpdateServiceRequest con clave extra lanza (.strict())', () => {
      expect(() => api.UpdateServiceRequestSchema.parse({ active: false, __extra: 1 })).toThrow();
    });
  });

  describe('DELETE business/services/{id} · lo que ha movido dinero no se borra', () => {
    it('borra el servicio que NUNCA se ha vendido', async () => {
      const before = (await api.getBusinessServices()).services.length;
      await expect(api.deleteBusinessService(NEVER_SOLD_ID)).resolves.toBeUndefined();

      const { services } = await api.getBusinessServices();
      expect(services.length).toBe(before - 1);
      expect(services.some((service) => service.id === NEVER_SOLD_ID)).toBe(false);
    });

    it('un servicio CON suscripciones da 409 tipado con sus recuentos', async () => {
      await expect(api.deleteBusinessService(CONTRACTED_ID)).rejects.toBeInstanceOf(
        api.ServiceHasSubscriptionsError,
      );

      // El error lleva los números para que la pantalla pueda ofrecer archivar.
      const error = await api.deleteBusinessService(CONTRACTED_ID).catch((err) => err);
      expect(error.liveSubscriptions).toBeGreaterThan(0);
      // El histórico pesa más que lo vivo: hay una cancelada que las facturas referencian.
      expect(error.totalSubscriptions).toBeGreaterThan(error.liveSubscriptions);
    });

    it('el servicio rechazado SIGUE en el catálogo', async () => {
      await api.deleteBusinessService(CONTRACTED_ID).catch(() => undefined);
      const { services } = await api.getBusinessServices();
      expect(services.some((service) => service.id === CONTRACTED_ID)).toBe(true);
    });

    it('un id que no existe da 404, no un borrado silencioso', async () => {
      await expect(api.deleteBusinessService('svc_no_existe')).rejects.toThrow();
    });
  });
});
